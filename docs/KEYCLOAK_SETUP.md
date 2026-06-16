# Keycloak Setup — e-ILP SSO

Configures the local Keycloak (from `docker-compose.yml`) so the Next.js app can
sign users in and the NestJS API can validate their tokens.

> Prerequisite: `docker compose up -d` and Keycloak healthy on
> <http://localhost:8081>. Bootstrap admin = `admin` / `admin`.

## 1. Realm + client + user

1. <http://localhost:8081/admin> → sign in as `admin`/`admin`.
2. **Create realm** → name `eilp`.
3. **Clients → Create client**
   - Client ID `eilp-web`, OpenID Connect → Next.
   - **Client authentication: ON**, **Standard flow: ON**, Direct access grants: ON → Next.
   - **Valid redirect URIs:** `http://localhost:3000/*` (also `http://localhost:3001/*`).
   - **Web origins:** `http://localhost:3000` → Save.
   - **Credentials** tab → copy the **Client secret** (= `AUTH_KEYCLOAK_SECRET`).
4. **Users → Create user** `testuser` (email verified ON) → **Credentials** → set password
   `Test@123`, Temporary OFF.

> A realm/client/user can also be provisioned via the Admin REST API
> (`/admin/realms`, `/admin/realms/eilp/clients`, `.../users`).

## 2. Environment variables

**Frontend — `apps/web/.env.local`**
```dotenv
AUTH_SECRET=<npx auth secret>
AUTH_TRUST_HOST=true
AUTH_KEYCLOAK_ID=eilp-web
AUTH_KEYCLOAK_SECRET=<client-secret>
AUTH_KEYCLOAK_ISSUER=http://localhost:8081/realms/eilp
NEXT_PUBLIC_API_URL=http://localhost:3333
```

**Backend — `apps/api/.env`**
```dotenv
KEYCLOAK_ISSUER=http://localhost:8081/realms/eilp
```
The API derives the JWKS URL: `${KEYCLOAK_ISSUER}/protocol/openid-connect/certs`.

## 3. Test

1. Start both apps (`pnpm --filter api run start:dev`, `pnpm --filter web run dev`).
2. <http://localhost:3000/login> → Sign in with Keycloak → `testuser` / `Test@123`.
3. Protected API test:
```bash
TOKEN=$(curl -s -X POST http://localhost:8081/realms/eilp/protocol/openid-connect/token \
  -d grant_type=password -d client_id=eilp-web -d client_secret=<secret> \
  -d username=testuser -d password=Test@123 | sed -E 's/.*"access_token":"([^"]+)".*/\1/')
curl -H "Authorization: Bearer $TOKEN" http://localhost:3333/api/v1/me        # 200
curl -i http://localhost:3333/api/v1/me                                       # 401
```

## Troubleshooting
- **invalid redirect_uri** — must match a Valid redirect URI (include `/*`).
- **401 with a valid token** — `KEYCLOAK_ISSUER` must equal the token `iss` exactly.
