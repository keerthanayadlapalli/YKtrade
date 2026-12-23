# Day 4: Authentication tour

| Part | Method | Proves who you are by |
|---|---|---|
| A | Email + password | Something you know + an email you own |
| B | Mobile + OTP | Something you have (phone) |
| C | GitHub login | Someone you trust vouches for you (OAuth) |
| D | Google login | Same as GitHub |

Real exchanges → email + password + OTP = **2FA**

## Part A: Email + password

**Problem:** typing an email doesn't prove it's yours

**Fix:** send a link to that inbox → clicking it proves you can read it

**Schema** (2 migrations)
- `email String? @unique` → the database allows no email (old users, mobile users later). The sign-up route requires one
- `emailVerified Boolean @default(false)` → everyone starts unverified
- `EmailVerification` → `token`, `userId`, `expiresAt`

**Sign-up and login**
- `EMAIL_PATTERN` → catches typos, doesn't prove the email exists
- `trim().toLowerCase()` → `Bob@Example.com` = `bob@example.com`
- `findFirst` + `OR` → "username OR email taken?" in one query
- Login → `login` (username or email) + password

**Mailpit:** fake inbox in Docker → `localhost:8025`. Emails sent by SMTP (port 1025)

**Verification flow**
1. **Make a code:** `randomBytes(32)` → unguessable
2. **Save it:** with user id + expiry (1 hour)
3. **Send the email**
   - `mailer.ts` sends it, using nodemailer
   - Contains a link with the code: `/auth/verify-email?token=<code>`
4. **User clicks the link:** `GET /auth/verify-email`
5. **Check the code:** exists and not expired?
6. **Mark verified:** `emailVerified = true`
7. **Delete the code:** link works only once

**Why**
- Verify route is **GET** → links in emails open in the browser = GET
- Same error for fake and expired codes → reveals nothing
- Run `npx prisma` from `backend` → elsewhere it downloads Prisma 8

**Where data arrives:** path → `req.params` · query (`?token=`) → `req.query` · body → `req.body`

## Part B: Mobile + OTP

**Idea:** no password → a code texted to your phone proves you **have** it. Sign-up and login are one flow

**Pretend SMS:** `sms.ts` prints the code in the server terminal. A real service (Twilio) would replace only that function

**Schema** (1 migration)
- `username` and `passwordHash` → optional (phone users have neither)
- `phone String? @unique`
- `OtpCode` → `phone`, `codeHash`, `expiresAt`, `attempts`, `createdAt` · `@@index([phone])` → fast lookups
- Not linked to `User` → a code can go to a number with no account yet
- Login fix: `!user.passwordHash` → phone users can't log in with a password, no crash

**Problem:** 6 digits = only 1,000,000 codes → a computer can try them all

**Protections**
| Protection | Why |
|---|---|
| 5-minute expiry | Less time to guess |
| 5 attempts | 5 out of 1,000,000 → almost no chance. **The key one** |
| 1 request per minute (429) | No endless fresh codes, no SMS bill attack |
| Code stored hashed (bcrypt) | Stolen database ≠ live codes |

**Request flow** (`POST /auth/otp/request`)
1. **Check phone:** `+` country code + number
2. **Cooldown:** code created in the last minute? → 429
3. **Make code:** `randomInt` → 6 digits (`padStart`)
4. **Save hash** with 5-minute expiry
5. **"Send" it:** `sendSms` → terminal

**Verify flow** (`POST /auth/otp/verify`)
1. **Find the newest code** for this phone
2. **Expired?** → refuse
3. **Count the attempt first:** `updateMany` where `attempts < 5` → `increment`. Changed 0 rows → limit reached
4. **Compare** with the hash → wrong? refuse
5. **Delete codes** → single use
6. **Find or create** the user by phone
7. **Reply with a token** → same as password login

**Why**
- Count the attempt in **one database step** → 30 guesses at once = only 5 checked (**race condition**)
- `randomInt`, not `Math.random()` → unpredictable
- Code sent as text (`"004821"`) → leading zeros kept
- Several servers running → only the first gets port 3000. Keep **one** server terminal

## Part C: GitHub login (OAuth)

**Idea:** no password with us → GitHub confirms who you are, we trust GitHub

**Setup:** register an OAuth app on GitHub → `GITHUB_CLIENT_ID` (public) + `GITHUB_CLIENT_SECRET` (never share) in `.env`. Callback URL → `http://localhost:3000/auth/github/callback`

**Schema** (1 migration)
- `OAuthAccount` → `provider`, `providerUserId`, `userId`
- `@@unique([provider, providerUserId])` → one GitHub account = one row
- Separate table → one user can link GitHub and Google later

**Routes**
| Route | Does |
|---|---|
| `GET /auth/github` | Sends user to GitHub |
| `GET /auth/github/callback` | GitHub sends user back → we log them in |

**Login flow**
1. **Make a state:** random value → saved in a cookie (`cookie-parser`)
2. **Redirect to GitHub** with `client_id`, `redirect_uri`, `scope`, `state`
3. **User clicks Authorize** → GitHub returns `code` + same `state`
4. **Check state:** returned state = cookie state?
   - No → link came from someone else's login → refuse
   - Delete cookie → used once
5. **Swap code + secret** for GitHub's access token (server only)
6. **Ask GitHub who this is:** `/user` → id, `/user/emails` → primary verified email
7. **Find or create** the user (linking rules)
8. **Reply with our JWT** → same as every other login

**Linking rules**
| Case | Do |
|---|---|
| GitHub id seen before | Log in that user |
| Email matches a **verified** user | Link to that user |
| Anything else | New user |

**Why**
- **Two tokens:** GitHub's → read profile once, thrown away. Ours (JWT) → logs into YKtrade
- **Verified only for linking:** attacker signs up with your email, never verifies → must not get your GitHub login
- Email taken by unverified user → new user without email (column is unique)
- Code alone is useless → needs the secret, which only the server has
- Cookie `httpOnly` (JS can't read) · 10-min expiry · `sameSite: "lax"` (sent on GitHub's redirect back)
- Test in the **browser**, not Postman → it follows redirects and keeps cookies
- Database "can't reach localhost:5432" → Docker restarted → `docker compose up -d` from `YKtrade`

## Part D: Google login (OpenID Connect)

**Idea:** same OAuth flow as GitHub + **OpenID Connect** → Google also sends an **ID token** (a JWT signed by Google) that says who the user is

**Setup:** Google Cloud Console → project → Google Auth Platform → add yourself as **test user** → create **Web application** client → `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` in `.env`

**Routes**
| Route | Does |
|---|---|
| `GET /auth/google` | Sends user to Google |
| `GET /auth/google/callback` | Google sends user back → we log them in |

**GitHub vs Google**
| | GitHub | Google |
|---|---|---|
| Who the user is | 2 extra requests (`/user`, `/user/emails`) | Inside the ID token |
| User id | `id` | `sub` |
| Scope | `read:user user:email` | `openid email` |
| Extra params | none | `response_type: "code"`, `grant_type: "authorization_code"` |

**Login flow**
1. **Make a state** → cookie, redirect to Google
2. **User picks account** → Google returns `code` + `state`
3. **Check state** → same as GitHub
4. **Swap code + secret** → access token + **ID token**
5. **Read the ID token** (`jwt.decode`) → `sub`, `email`, `email_verified`
6. **Find or create** the user → `findOrCreateOAuthUser`
7. **Reply with our JWT**

**Shared linking:** `findOrCreateOAuthUser(provider, providerUserId, email)` → one copy of the rules for GitHub and Google. Change once, both follow

**Why**
- `jwt.decode` only reads, `jwt.verify` checks the signature
- Decode is acceptable here → token came straight from Google to our server
- Same verified email on GitHub and Google → linked → one user, two login buttons
- `.env` value wrong → `invalid_client`. Changed `.env` → restart server

## Comparing the four

| Method | User needs | We store | Weak spot |
|---|---|---|---|
| Email + password | Password + inbox | Password hash | Weak or reused passwords |
| Mobile + OTP | Phone | Code hash (5 min) | SMS cost, SIM swap |
| GitHub | GitHub account | GitHub id | Depends on GitHub |
| Google | Google account | Google id (`sub`) | Depends on Google |

All four end the same way → **our JWT** → `requireAuth` works for every user

**Problem left:** Google ID token is only decoded → verify signature, issuer, audience and expiry with `google-auth-library`
