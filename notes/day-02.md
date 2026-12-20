# Day 2: Saving data in a database

**Goal:** orders survive a server restart.

## Built
- `docker-compose.yml` (in `YKtrade`): runs PostgreSQL in Docker
- `backend/.env`: the database address (`DATABASE_URL`), kept out of the code
- `backend/prisma.config.ts`: tells Prisma where the schema, migrations and database are
- `backend/prisma/schema.prisma`: describes the `Market` and `Order` tables
- `backend/prisma/migrations/..._init/`: the SQL that created those tables
- `backend/src/db.ts`: one shared database connection
- `backend/src/seed.ts`: adds Bitcoin and Ethereum to `Market`
- `backend/src/index.ts`: routes now read and write the database instead of arrays

## Concepts
- **Database:** a separate program that stores data on disk, so it survives restarts.
- **Docker:** runs programs in sealed boxes. **Image** = recipe, **container** = running copy.
- **Volume:** storage outside the container. `docker compose down` deletes the container, not the volume.
- **Port mapping** `5432:5432`: a door from your laptop into the container.
- **SQL:** `CREATE TABLE`, `INSERT`, `SELECT`, `UPDATE`, `DELETE`. Together, CRUD.
- **Primary key:** a unique id for each row. **Foreign key:** a column pointing to a row in another table.
- **ORM (Prisma):** write TypeScript, and it sends SQL for you.
- **Migration:** a saved SQL change to the tables. The history lets anyone rebuild the same tables.
- **Environment variables:** settings like passwords, read through `process.env`, kept in `.env`.
- **`async` / `await`:** the database takes time to answer, so wait for the result.

## Decisions and why
- **PostgreSQL:** reliable and free, and real exchanges use it.
- **Docker for the database:** one file to set up, nothing installed on Windows, easy to delete.
- **Prisma 7, pinned with `@7`:** stable. `latest` was an unfinished version 8.
- **Schema is the source of truth:** `types.ts` was deleted, and types come from Prisma.
- **Foreign key from `Order` to `Market`:** the database itself refuses orders for fake markets.
- **`upsert` in the seed:** safe to run many times (idempotent).
- **One shared `prisma` in `db.ts`:** avoids opening too many connections.
- **`qty` is a `Float` for now:** decimals can be slightly off (`0.1 + 0.2`), so money will need a safer type.

## Mistakes I hit
- `npm run dev` in `YKtrade` → `package.json` is in `backend`.
- `/q` → it's `\q` with a backslash, typed in the terminal.
- Terminal stuck after `\dt` → psql's pager. Press `q`, or add `-P pager=off`.
- `schema.prisma` inside `src` → it belongs in `backend/prisma`.
- Pasted the prompt line (`keert@LAPTOP...$`) → only type what comes after `$`.
- `Cannot GET /` → there's no route for `/`. Use `/markets` or `/orders`.

## Commands
```bash
docker compose up -d                  # start the database (in YKtrade)
docker compose down                   # remove the container, keep the data
docker compose down -v                # also DELETE all data
docker compose exec postgres psql -U yktrade   # open the database prompt (\q to leave)
npx prisma migrate dev --name what-changed     # schema change → database
npx prisma generate                            # schema change → TypeScript code
node src/seed.ts                               # add starting data
```

## Git and GitHub
- **Git** saves snapshots (**commits**) on my laptop, in `YKtrade/.git`. **GitHub** keeps a copy online.
- **Commit ≠ push.** Commit saves on the laptop only. Push uploads to GitHub. Need both.
- **`.gitignore`** lists files never to save: `.env` (secrets), `node_modules/`, `generated/` (rebuildable).
- **`git init` goes in the top folder** (`YKtrade`). In `backend` it missed `.gitignore` and showed 11,000+ files.
- **`origin`** = nickname for the GitHub address. **Branch** = a line of commits. Mine is `main`.
- `git status` saying "ahead of 'origin/main'" means I forgot to push.
- Repository: https://github.com/keerthanayadlapalli/YKtrade

```bash
git status                       # what changed, and is anything unpushed?
git add .                        # choose everything for the snapshot
git commit -m "what changed"     # save the snapshot on the laptop
git push                         # upload to GitHub
```

## One line
The server no longer keeps data in memory: it sends it to PostgreSQL through Prisma, so nothing is lost on restart.
