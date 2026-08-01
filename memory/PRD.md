# CareShare — NGO Medical Equipment Sharing (PRD)

## Overview
Aggregator mobile app (Expo React Native + FastAPI + MongoDB) that lets an NGO share medical equipment (patient beds, oxygen concentrators, etc.) with people in need at zero cost. Patients register with mobile OTP, browse inventory, submit a zero-fee request, and the NGO approves/denies to arrange logistics.

## User Roles
1. **NGO Admin** — JWT email/password auth. Pre-seeded from env (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
2. **Patient** — Mobile-number + demo OTP registration/login (challenge stored server-side, hashed).
3. **Guest** — Can browse Discover without login.

## Screens
- **/** Landing (choose Patient / Guest / NGO)
- **/patient/auth** Register / Login with mobile + OTP
- **/patient (tabs)** Discover · Cart · Requests · Profile
- **/patient/equipment/[id]** Item detail with quantity + Add to Cart
- **/patient/checkout** Address review + notes + Submit (zero fees, confirmation modal)
- **/ngo/login**
- **/ngo (tabs)** Dashboard · Inventory · Requests · Account
- **/ngo/equipment/edit** Create / Edit item modal (with confirmation)

## Backend endpoints (prefixed `/api`)
- `POST /auth/admin/login`, `GET /auth/admin/me`
- `POST /auth/patient/register`, `POST /auth/patient/login`, `POST /auth/patient/verify-otp`, `GET /auth/patient/me`
- `GET /equipment`, `GET /equipment/{id}`, `POST /equipment` (admin), `PUT /equipment/{id}` (admin), `DELETE /equipment/{id}` (admin)
- `POST /requests` (patient), `GET /requests/mine` (patient)
- `GET /requests` (admin, optional `?status=`), `PATCH /requests/{id}/status` (admin)
- `GET /admin/stats` (admin)

## Data
Collections: `ngo_admins`, `patients` (unique mobile), `equipment`, `requests`, `otp_challenges` (TTL). All `_id` excluded from responses.

## Key Business Rules
- Zero fees on all requests.
- Unavailable items (`quantity == 0`) are non-selectable on the discover page (dimmed, not tappable).
- Accepting a request decrements stock for each item; moving away from `accepted` restores stock.
- All destructive/inventory actions have confirmation prompts (custom modal, no OS alerts).

## Integrations
- Custom JWT auth with bcrypt via `passlib`.
- Demo OTP (auto-generated 6 digits, returned in API response and shown in UI). Not for production.
- `expo-image-picker` for equipment photos (stored base64 inside the equipment document).

## Design
Calm medical blue/white (primary `#0066CC`), iOS-native clean look. Bottom tabs for both patient and NGO. Sticky footer CTAs. Toast + confirm modal pattern (no native Alert).
