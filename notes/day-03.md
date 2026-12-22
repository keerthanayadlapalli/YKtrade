# Day 3: Users, login and logout

**Problem:** orders didn't belong to anyone. Anyone could place or see every order.

**Two words**
- **Authentication** → *who are you?* (login)
- **Authorization** → *are you allowed?* (you see only your orders)

**Schema changes** (2 new migrations)
- `User` → `id`, `username` (`@unique`), `passwordHash`, `createdAt`
- `Order` gets `userId` + relation → every order must belong to a real user
- Old order had no user → migration refused → deleted the test order first
- `RevokedToken` → `tokenId`, `expiresAt` → the logout blocklist
- After changing the schema, TypeScript flagged the code missing `userId` → Prisma's types keep code in sync with the database

**Passwords: bcrypt**
- Never store real passwords → store a **hash** (one-way scramble)
- bcrypt is deliberately slow (`10`) → guessing billions of passwords takes years
- **Salt** → random extra per user → same password ≠ same hash
- Login: `bcrypt.compare(typed, storedHash)` → true / false

**Tokens: JWT**
- After login, the server gives a **token** = wristband → no password on every request
- 3 parts: header . payload (`userId`, `jti`, `exp`) . signature
- Payload is readable by anyone → never put secrets in it
- Signed with `JWT_SECRET` (in `.env`) → can't be forged or changed
- `expiresIn: "1d"` → a stolen token only works for a while
- `jti` → each token's own id (needed for logout)

**The guard: `requireAuth`** (middleware in `auth.ts`)
1. Header `Authorization: Bearer <token>` present? No → 401 "Please log in"
2. Signature valid, not expired? No → 401 "Invalid or expired token"
3. On the blocklist? Yes → 401 "You have logged out"
4. All OK → `res.locals.userId = ...` → `next()` → the route runs

Cheap checks first, the database check last.

**Routes**
| Route | Guard? | Does |
|---|---|---|
| `POST /auth/signup` | No | Check input → username free? (409) → hash → save |
| `POST /auth/login` | No | Find user → compare hash → reply with token |
| `POST /auth/logout` | Yes | Put this token's `jti` on the blocklist |
| `POST /orders` | Yes | Save the order with `userId` from the token |
| `GET /orders` | Yes | Only orders `where userId` = mine |

**Flows**
- **Sign up:** username + password → hash → save user
- **Log in:** username + password → compare with hash → ✓ → token
- **Place order:** order + token → guard → saved with my `userId`
- **My orders:** token → guard → only my orders
- **Log out:** token → guard → token added to blocklist → that token is refused from now on (other devices stay logged in)

**Why**
- Same message for a wrong username and a wrong password → attackers can't discover which usernames exist
- Never send `passwordHash` back in replies
- Without `requireAuth`, `userId` was `undefined` → Prisma ignored the filter → everyone saw every order. **Test security by trying to break in**
- Server is **stateless** → it doesn't remember logins → every request must carry the token (also in Postman)
- Browser address bar = GET only → POST routes need curl / Postman
- Login is POST → the password goes in the body, not the URL

**New tools:** `bcrypt`, `jsonwebtoken`, Postman

**Still to do on day 3:** login with email · login with mobile + OTP
