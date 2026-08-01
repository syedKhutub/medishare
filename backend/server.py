from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime, timedelta, timezone
from passlib.context import CryptContext
import jwt
from jwt import PyJWTError
import uuid
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
ADMIN_EMAIL = os.environ["ADMIN_EMAIL"]
ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]

ALGORITHM = "HS256"
ADMIN_TOKEN_MIN = 60 * 24  # 24h
PATIENT_TOKEN_MIN = 60 * 24 * 30  # 30d
OTP_EXPIRE_MIN = 5

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI()
api = APIRouter(prefix="/api")

pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
admin_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/admin/login", auto_error=False)
patient_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/patient/verify-otp", auto_error=False)


def hash_pw(p: str) -> str:
    return pwd_ctx.hash(p)


def verify_pw(p: str, h: str) -> bool:
    try:
        return pwd_ctx.verify(p, h)
    except Exception:
        return False


def make_token(sub: str, kind: str, minutes: int) -> str:
    exp = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    return jwt.encode({"sub": sub, "kind": kind, "exp": exp}, JWT_SECRET, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    return jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])


async def get_current_admin(token: Optional[str] = Depends(admin_scheme)):
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = decode_token(token)
        if payload.get("kind") != "admin":
            raise HTTPException(status_code=401, detail="Invalid token")
        email = payload.get("sub")
    except PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    admin = await db.ngo_admins.find_one({"email": email}, {"_id": 0})
    if not admin:
        raise HTTPException(status_code=401, detail="Admin not found")
    return admin


async def get_current_patient(token: Optional[str] = Depends(patient_scheme)):
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = decode_token(token)
        if payload.get("kind") != "patient":
            raise HTTPException(status_code=401, detail="Invalid token")
        pid = payload.get("sub")
    except PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    patient = await db.patients.find_one({"id": pid}, {"_id": 0})
    if not patient:
        raise HTTPException(status_code=401, detail="Patient not found")
    return patient


# ---------- Models ----------
class AdminLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResp(BaseModel):
    access_token: str
    token_type: str = "bearer"


class OtpRequestModel(BaseModel):
    name: str
    mobile: str
    address: str


class OtpLoginRequest(BaseModel):
    mobile: str


class OtpVerify(BaseModel):
    challenge_id: str
    otp: str


class Equipment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str
    description: str = ""
    quantity: int = 0
    image_base64: str = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class EquipmentCreate(BaseModel):
    name: str
    category: str
    description: str = ""
    quantity: int = 0
    image_base64: str = ""


class EquipmentUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    quantity: Optional[int] = None
    image_base64: Optional[str] = None


class CartItem(BaseModel):
    equipment_id: str
    quantity: int = 1


class CheckoutBody(BaseModel):
    items: List[CartItem]
    notes: str = ""


class RequestStatusUpdate(BaseModel):
    status: str  # accepted | denied | pending


# ---------- Startup ----------
@app.on_event("startup")
async def startup():
    await db.ngo_admins.create_index("email", unique=True)
    await db.patients.create_index("mobile", unique=True)
    await db.equipment.create_index("id", unique=True)
    await db.requests.create_index("id", unique=True)
    await db.otp_challenges.create_index("expires_at", expireAfterSeconds=0)

    existing = await db.ngo_admins.find_one({"email": ADMIN_EMAIL})
    if not existing:
        await db.ngo_admins.insert_one({
            "email": ADMIN_EMAIL,
            "password_hash": hash_pw(ADMIN_PASSWORD),
            "name": "NGO Admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logging.info("Seeded default admin: %s", ADMIN_EMAIL)


# ---------- Health ----------
@api.get("/")
async def root():
    return {"ok": True, "service": "ngo-medshare"}


# ---------- NGO Auth ----------
@api.post("/auth/admin/login", response_model=TokenResp)
async def admin_login(body: AdminLogin):
    admin = await db.ngo_admins.find_one({"email": body.email})
    if not admin or not verify_pw(body.password, admin["password_hash"]):
        raise HTTPException(status_code=400, detail="Invalid email or password")
    return TokenResp(access_token=make_token(admin["email"], "admin", ADMIN_TOKEN_MIN))


@api.get("/auth/admin/me")
async def admin_me(admin=Depends(get_current_admin)):
    return {"email": admin["email"], "name": admin.get("name", "NGO Admin")}


# ---------- Patient Auth (OTP) ----------
@api.post("/auth/patient/register")
async def patient_register(body: OtpRequestModel):
    existing = await db.patients.find_one({"mobile": body.mobile})
    if existing:
        raise HTTPException(status_code=409, detail="Mobile already registered. Please login.")
    challenge_id = str(uuid.uuid4())
    otp = f"{random.randint(0, 999999):06d}"
    await db.otp_challenges.insert_one({
        "id": challenge_id,
        "mode": "register",
        "name": body.name,
        "mobile": body.mobile,
        "address": body.address,
        "otp_hash": hash_pw(otp),
        "expires_at": datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRE_MIN),
    })
    # Demo/mock: return OTP in response
    return {"challenge_id": challenge_id, "demo_otp": otp, "message": "OTP sent (demo mode)"}


@api.post("/auth/patient/login")
async def patient_login(body: OtpLoginRequest):
    patient = await db.patients.find_one({"mobile": body.mobile}, {"_id": 0})
    if not patient:
        raise HTTPException(status_code=404, detail="Mobile not registered")
    challenge_id = str(uuid.uuid4())
    otp = f"{random.randint(0, 999999):06d}"
    await db.otp_challenges.insert_one({
        "id": challenge_id,
        "mode": "login",
        "mobile": body.mobile,
        "otp_hash": hash_pw(otp),
        "expires_at": datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRE_MIN),
    })
    return {"challenge_id": challenge_id, "demo_otp": otp, "message": "OTP sent (demo mode)"}


@api.post("/auth/patient/verify-otp")
async def patient_verify(body: OtpVerify):
    ch = await db.otp_challenges.find_one({"id": body.challenge_id})
    if not ch:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")
    if ch["expires_at"].replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="OTP expired")
    if not verify_pw(body.otp, ch["otp_hash"]):
        raise HTTPException(status_code=400, detail="Incorrect OTP")

    if ch["mode"] == "register":
        pid = str(uuid.uuid4())
        patient_doc = {
            "id": pid,
            "name": ch["name"],
            "mobile": ch["mobile"],
            "address": ch["address"],
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.patients.insert_one(patient_doc)
        patient_doc.pop("_id", None)
    else:
        patient_doc = await db.patients.find_one({"mobile": ch["mobile"]}, {"_id": 0})
        pid = patient_doc["id"]

    await db.otp_challenges.delete_one({"id": body.challenge_id})
    token = make_token(pid, "patient", PATIENT_TOKEN_MIN)
    return {"access_token": token, "token_type": "bearer", "patient": patient_doc}


@api.get("/auth/patient/me")
async def patient_me(patient=Depends(get_current_patient)):
    return patient


# ---------- Equipment ----------
@api.get("/equipment", response_model=List[Equipment])
async def list_equipment():
    items = await db.equipment.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [Equipment(**it) for it in items]


@api.get("/equipment/{eid}", response_model=Equipment)
async def get_equipment(eid: str):
    it = await db.equipment.find_one({"id": eid}, {"_id": 0})
    if not it:
        raise HTTPException(status_code=404, detail="Not found")
    return Equipment(**it)


@api.post("/equipment", response_model=Equipment)
async def create_equipment(body: EquipmentCreate, admin=Depends(get_current_admin)):
    eq = Equipment(**body.dict())
    await db.equipment.insert_one(eq.dict())
    return eq


@api.put("/equipment/{eid}", response_model=Equipment)
async def update_equipment(eid: str, body: EquipmentUpdate, admin=Depends(get_current_admin)):
    existing = await db.equipment.find_one({"id": eid}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Not found")
    update = {k: v for k, v in body.dict().items() if v is not None}
    if update:
        await db.equipment.update_one({"id": eid}, {"$set": update})
    it = await db.equipment.find_one({"id": eid}, {"_id": 0})
    return Equipment(**it)


@api.delete("/equipment/{eid}")
async def delete_equipment(eid: str, admin=Depends(get_current_admin)):
    res = await db.equipment.delete_one({"id": eid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


# ---------- Requests ----------
@api.post("/requests")
async def create_request(body: CheckoutBody, patient=Depends(get_current_patient)):
    if not body.items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    # Validate all items available
    detailed_items = []
    for item in body.items:
        eq = await db.equipment.find_one({"id": item.equipment_id}, {"_id": 0})
        if not eq:
            raise HTTPException(status_code=400, detail=f"Equipment not found: {item.equipment_id}")
        if eq["quantity"] < item.quantity:
            raise HTTPException(status_code=400, detail=f"{eq['name']} not available in requested quantity")
        detailed_items.append({
            "equipment_id": eq["id"],
            "name": eq["name"],
            "category": eq["category"],
            "image_base64": eq.get("image_base64", ""),
            "quantity": item.quantity,
        })

    req = {
        "id": str(uuid.uuid4()),
        "patient_id": patient["id"],
        "patient_name": patient["name"],
        "patient_mobile": patient["mobile"],
        "patient_address": patient["address"],
        "items": detailed_items,
        "notes": body.notes,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.requests.insert_one(req)
    req.pop("_id", None)
    return req


@api.get("/requests/mine")
async def my_requests(patient=Depends(get_current_patient)):
    rows = await db.requests.find({"patient_id": patient["id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return rows


@api.get("/requests")
async def all_requests(admin=Depends(get_current_admin), status: Optional[str] = None):
    q = {}
    if status:
        q["status"] = status
    rows = await db.requests.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return rows


@api.patch("/requests/{rid}/status")
async def update_request_status(rid: str, body: RequestStatusUpdate, admin=Depends(get_current_admin)):
    if body.status not in ("accepted", "denied", "pending"):
        raise HTTPException(status_code=400, detail="Invalid status")
    req = await db.requests.find_one({"id": rid}, {"_id": 0})
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    prev = req["status"]
    new = body.status
    if prev == new:
        return req

    # Stock delta: decrement on accept, restore on move from accepted to something else
    if new == "accepted" and prev != "accepted":
        # Verify stock and decrement
        for it in req["items"]:
            eq = await db.equipment.find_one({"id": it["equipment_id"]}, {"_id": 0})
            if not eq or eq["quantity"] < it["quantity"]:
                raise HTTPException(status_code=400, detail=f"Insufficient stock for {it['name']}")
        for it in req["items"]:
            await db.equipment.update_one({"id": it["equipment_id"]}, {"$inc": {"quantity": -it["quantity"]}})
    if prev == "accepted" and new != "accepted":
        for it in req["items"]:
            await db.equipment.update_one({"id": it["equipment_id"]}, {"$inc": {"quantity": it["quantity"]}})

    await db.requests.update_one({"id": rid}, {"$set": {"status": new, "updated_at": datetime.now(timezone.utc).isoformat()}})
    updated = await db.requests.find_one({"id": rid}, {"_id": 0})
    return updated


@api.get("/admin/stats")
async def admin_stats(admin=Depends(get_current_admin)):
    total_items = await db.equipment.count_documents({})
    in_stock = 0
    async for e in db.equipment.find({}, {"quantity": 1, "_id": 0}):
        if e.get("quantity", 0) > 0:
            in_stock += 1
    pending = await db.requests.count_documents({"status": "pending"})
    accepted = await db.requests.count_documents({"status": "accepted"})
    denied = await db.requests.count_documents({"status": "denied"})
    return {
        "total_items": total_items,
        "in_stock_items": in_stock,
        "pending_requests": pending,
        "accepted_requests": accepted,
        "denied_requests": denied,
    }


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown():
    client.close()
