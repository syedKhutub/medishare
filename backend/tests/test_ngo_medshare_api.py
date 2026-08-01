"""
Backend API tests for NGO Medical Equipment Sharing app.
Covers: health, admin auth, patient OTP register/login/verify, equipment CRUD,
requests flow with stock decrement/restore, admin stats.
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://aid-locker.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@ngo.org"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="session")
def s():
    return requests.Session()


@pytest.fixture(scope="session")
def admin_token(s):
    r = s.post(f"{API}/auth/admin/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


@pytest.fixture(scope="session")
def patient_mobile():
    # Unique per run to avoid duplicate collisions
    return "9" + str(uuid.uuid4().int)[:9]


@pytest.fixture(scope="session")
def patient_token(s, patient_mobile):
    reg = s.post(f"{API}/auth/patient/register", json={
        "name": "TEST_Patient",
        "mobile": patient_mobile,
        "address": "123 Test Street"
    })
    assert reg.status_code == 200, reg.text
    j = reg.json()
    assert "challenge_id" in j and "demo_otp" in j
    verify = s.post(f"{API}/auth/patient/verify-otp", json={
        "challenge_id": j["challenge_id"],
        "otp": j["demo_otp"]
    })
    assert verify.status_code == 200, verify.text
    return verify.json()["access_token"]


@pytest.fixture(scope="session")
def patient_headers(patient_token):
    return {"Authorization": f"Bearer {patient_token}"}


# ---------- Health ----------
class TestHealth:
    def test_root(self, s):
        r = s.get(f"{API}/")
        assert r.status_code == 200
        assert r.json().get("ok") is True


# ---------- Admin Auth ----------
class TestAdminAuth:
    def test_admin_login_success(self, s):
        r = s.post(f"{API}/auth/admin/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        j = r.json()
        assert "access_token" in j
        assert j.get("token_type") == "bearer"

    def test_admin_login_wrong_password(self, s):
        r = s.post(f"{API}/auth/admin/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 400
        assert "detail" in r.json()

    def test_admin_me_with_token(self, s, admin_headers):
        r = s.get(f"{API}/auth/admin/me", headers=admin_headers)
        assert r.status_code == 200
        j = r.json()
        assert j["email"] == ADMIN_EMAIL
        assert "name" in j

    def test_admin_me_without_token(self, s):
        r = s.get(f"{API}/auth/admin/me")
        assert r.status_code == 401


# ---------- Patient Auth (OTP) ----------
class TestPatientAuth:
    def test_register_returns_challenge_and_demo_otp(self, s):
        mobile = "9" + str(uuid.uuid4().int)[:9]
        r = s.post(f"{API}/auth/patient/register", json={
            "name": "TEST_P1", "mobile": mobile, "address": "addr"
        })
        assert r.status_code == 200
        j = r.json()
        assert "challenge_id" in j
        assert "demo_otp" in j
        assert len(j["demo_otp"]) == 6

    def test_register_duplicate_mobile_409(self, s, patient_mobile, patient_token):
        # patient_token fixture ensures patient_mobile is registered
        r = s.post(f"{API}/auth/patient/register", json={
            "name": "dup", "mobile": patient_mobile, "address": "addr"
        })
        assert r.status_code == 409

    def test_verify_wrong_otp(self, s):
        mobile = "9" + str(uuid.uuid4().int)[:9]
        reg = s.post(f"{API}/auth/patient/register", json={
            "name": "TEST_P2", "mobile": mobile, "address": "addr"
        }).json()
        r = s.post(f"{API}/auth/patient/verify-otp", json={
            "challenge_id": reg["challenge_id"], "otp": "000000" if reg["demo_otp"] != "000000" else "111111"
        })
        assert r.status_code == 400

    def test_verify_creates_patient_and_no_underscore_id(self, s):
        mobile = "9" + str(uuid.uuid4().int)[:9]
        reg = s.post(f"{API}/auth/patient/register", json={
            "name": "TEST_P3", "mobile": mobile, "address": "addr"
        }).json()
        r = s.post(f"{API}/auth/patient/verify-otp", json={
            "challenge_id": reg["challenge_id"], "otp": reg["demo_otp"]
        })
        assert r.status_code == 200
        j = r.json()
        assert "access_token" in j
        assert "patient" in j
        assert "_id" not in j["patient"]
        assert j["patient"]["mobile"] == mobile
        assert "id" in j["patient"]

    def test_patient_login_unknown_mobile_404(self, s):
        r = s.post(f"{API}/auth/patient/login", json={"mobile": "0000000000"})
        assert r.status_code == 404

    def test_patient_login_registered_returns_otp_and_verify(self, s, patient_mobile, patient_token):
        login = s.post(f"{API}/auth/patient/login", json={"mobile": patient_mobile})
        assert login.status_code == 200
        lj = login.json()
        assert "challenge_id" in lj and "demo_otp" in lj
        v = s.post(f"{API}/auth/patient/verify-otp", json={
            "challenge_id": lj["challenge_id"], "otp": lj["demo_otp"]
        })
        assert v.status_code == 200
        vj = v.json()
        assert "access_token" in vj
        assert "_id" not in vj["patient"]
        assert vj["patient"]["mobile"] == patient_mobile

    def test_patient_me(self, s, patient_headers, patient_mobile):
        r = s.get(f"{API}/auth/patient/me", headers=patient_headers)
        assert r.status_code == 200
        j = r.json()
        assert j["mobile"] == patient_mobile
        assert "_id" not in j


# ---------- Equipment ----------
class TestEquipment:
    equipment_id = None

    def test_create_requires_admin(self, s):
        r = s.post(f"{API}/equipment", json={"name": "X", "category": "Y", "quantity": 1})
        assert r.status_code == 401

    def test_create_equipment(self, s, admin_headers):
        payload = {
            "name": "TEST_Wheelchair",
            "category": "Mobility",
            "description": "Test wheelchair",
            "quantity": 5,
            "image_base64": "iVBORw0KGgo="
        }
        r = s.post(f"{API}/equipment", json=payload, headers=admin_headers)
        assert r.status_code == 200, r.text
        j = r.json()
        assert "id" in j
        assert j["name"] == payload["name"]
        assert j["quantity"] == 5
        assert "_id" not in j
        # Try UUID parse
        uuid.UUID(j["id"])
        TestEquipment.equipment_id = j["id"]

    def test_list_equipment_public(self, s):
        r = s.get(f"{API}/equipment")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert any(it["id"] == TestEquipment.equipment_id for it in items)
        for it in items:
            assert "_id" not in it

    def test_get_equipment(self, s):
        r = s.get(f"{API}/equipment/{TestEquipment.equipment_id}")
        assert r.status_code == 200
        assert r.json()["id"] == TestEquipment.equipment_id

    def test_update_equipment(self, s, admin_headers):
        r = s.put(f"{API}/equipment/{TestEquipment.equipment_id}",
                  json={"quantity": 10, "description": "updated"}, headers=admin_headers)
        assert r.status_code == 200
        j = r.json()
        assert j["quantity"] == 10
        assert j["description"] == "updated"
        # verify via GET
        g = s.get(f"{API}/equipment/{TestEquipment.equipment_id}").json()
        assert g["quantity"] == 10

    def test_update_requires_admin(self, s):
        r = s.put(f"{API}/equipment/{TestEquipment.equipment_id}", json={"quantity": 1})
        assert r.status_code == 401

    def test_delete_requires_admin(self, s):
        r = s.delete(f"{API}/equipment/{TestEquipment.equipment_id}")
        assert r.status_code == 401


# ---------- Requests flow ----------
class TestRequestsFlow:
    equipment_id = None
    request_id = None

    @pytest.fixture(autouse=True, scope="class")
    def setup_equipment(self, request):
        # Use module-level session
        s = requests.Session()
        admin = s.post(f"{API}/auth/admin/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}).json()
        headers = {"Authorization": f"Bearer {admin['access_token']}"}
        r = s.post(f"{API}/equipment", json={
            "name": "TEST_Oxygen", "category": "Respiratory", "quantity": 3
        }, headers=headers)
        TestRequestsFlow.equipment_id = r.json()["id"]
        yield
        # cleanup
        s.delete(f"{API}/equipment/{TestRequestsFlow.equipment_id}", headers=headers)

    def test_create_request_insufficient_stock(self, s, patient_headers):
        r = s.post(f"{API}/requests", json={
            "items": [{"equipment_id": TestRequestsFlow.equipment_id, "quantity": 999}],
            "notes": "too many"
        }, headers=patient_headers)
        assert r.status_code == 400

    def test_create_request_success(self, s, patient_headers):
        r = s.post(f"{API}/requests", json={
            "items": [{"equipment_id": TestRequestsFlow.equipment_id, "quantity": 2}],
            "notes": "urgent"
        }, headers=patient_headers)
        assert r.status_code == 200, r.text
        j = r.json()
        assert j["status"] == "pending"
        assert "_id" not in j
        assert len(j["items"]) == 1
        assert j["items"][0]["quantity"] == 2
        TestRequestsFlow.request_id = j["id"]

    def test_my_requests(self, s, patient_headers):
        r = s.get(f"{API}/requests/mine", headers=patient_headers)
        assert r.status_code == 200
        rows = r.json()
        assert any(x["id"] == TestRequestsFlow.request_id for x in rows)

    def test_admin_list_all_requests(self, s, admin_headers):
        r = s.get(f"{API}/requests", headers=admin_headers)
        assert r.status_code == 200
        assert any(x["id"] == TestRequestsFlow.request_id for x in r.json())

    def test_admin_list_filter_pending(self, s, admin_headers):
        r = s.get(f"{API}/requests?status=pending", headers=admin_headers)
        assert r.status_code == 200
        rows = r.json()
        assert all(x["status"] == "pending" for x in rows)
        assert any(x["id"] == TestRequestsFlow.request_id for x in rows)

    def test_accept_decrements_stock(self, s, admin_headers):
        # stock currently 3
        r = s.patch(f"{API}/requests/{TestRequestsFlow.request_id}/status",
                    json={"status": "accepted"}, headers=admin_headers)
        assert r.status_code == 200
        assert r.json()["status"] == "accepted"
        eq = s.get(f"{API}/equipment/{TestRequestsFlow.equipment_id}").json()
        assert eq["quantity"] == 1  # 3 - 2

    def test_accepted_to_denied_restores(self, s, admin_headers):
        r = s.patch(f"{API}/requests/{TestRequestsFlow.request_id}/status",
                    json={"status": "denied"}, headers=admin_headers)
        assert r.status_code == 200
        assert r.json()["status"] == "denied"
        eq = s.get(f"{API}/equipment/{TestRequestsFlow.equipment_id}").json()
        assert eq["quantity"] == 3

    def test_denied_to_pending_no_stock_change(self, s, admin_headers):
        eq_before = s.get(f"{API}/equipment/{TestRequestsFlow.equipment_id}").json()["quantity"]
        r = s.patch(f"{API}/requests/{TestRequestsFlow.request_id}/status",
                    json={"status": "pending"}, headers=admin_headers)
        assert r.status_code == 200
        eq_after = s.get(f"{API}/equipment/{TestRequestsFlow.equipment_id}").json()["quantity"]
        assert eq_before == eq_after

    def test_invalid_status_400(self, s, admin_headers):
        r = s.patch(f"{API}/requests/{TestRequestsFlow.request_id}/status",
                    json={"status": "bogus"}, headers=admin_headers)
        assert r.status_code == 400


# ---------- Admin Stats ----------
class TestAdminStats:
    def test_stats_shape(self, s, admin_headers):
        r = s.get(f"{API}/admin/stats", headers=admin_headers)
        assert r.status_code == 200
        j = r.json()
        for k in ("total_items", "in_stock_items", "pending_requests", "accepted_requests", "denied_requests"):
            assert k in j
            assert isinstance(j[k], int)

    def test_stats_requires_admin(self, s):
        r = s.get(f"{API}/admin/stats")
        assert r.status_code == 401
