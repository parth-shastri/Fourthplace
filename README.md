# Fourth Place

Fourth Place is an art café in Satara. This repository contains the public website, website studio, and NFC loyalty workspace.

The interface uses Jost, shadcn/ui, Radix, Recharts, and React Sketch Canvas. React 19, Tailwind 4, and Vite build the frontend. FastAPI serves both applications.

## Local development

Use Python 3.12 and Node 24.

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `JWT_SECRET` to a private random value.
3. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to create the website administrator.
4. Install the backend dependencies.

```sh
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/uvicorn main:app --host 127.0.0.1 --port 8001
```

Install and start the frontend from a second terminal.

```sh
cd frontend
npm ci
npm run dev
```

Open [the website](http://127.0.0.1:5173), [the website studio](http://127.0.0.1:5173/admin), or [the loyalty workspace](http://127.0.0.1:5173/staff).

The Vite proxy preserves the request host. Loyalty writes require same-origin requests, a staff session cookie, and a CSRF token.

## Loyalty setup

The first loyalty account must be an administrator. Create it from the backend directory.

```sh
.venv/bin/python -m loyalty.cli create-staff
```

The command requests the password privately. Later administrators can create and manage staff accounts in the interface.

An administrator must set the earning rule and add rewards before staff record purchases. The application does not assume Fourth Place’s earning policy.

A card tap opens a member profile. It does not add points or record a purchase. Staff enter a purchase amount and a unique receipt number. Redemptions deduct points and write a ledger entry together. Retries reuse an operation ID.

### Extra earning rules

An administrator adds extra rules in **Earning rules**. Each rule has its own values and an active switch. A new workspace has no extra rules.

| Rule | Effect |
| --- | --- |
| Welcome bonus | Gives points when a member joins |
| Visit milestone | Gives points on every nth qualifying purchase |
| Minimum spend or daily cap | Stops points for small purchases or extra purchases on one day |
| Quiet hours | Multiplies points on set days and times |
| Birthday bonus | Multiplies points near the birthday of the member |
| Referral | Gives points to both members after the first qualifying purchase of the new member |
| Tier | Multiplies points after enough purchases or spend in a period |
| Item bonus | Gives points for each item that staff enter |

The limits apply first. If two or more multipliers match, the member gets the highest one. Bonuses add together. Each bonus has its own ledger entry.

### Coupons

An administrator adds coupons in **Rewards**. A coupon gives an amount off, a percentage off, a free item, or bonus points. It can have a minimum bill, dates, and use limits.

A coupon is for everyone or for chosen members. An administrator gives a coupon to a chosen member from the profile of the member. Staff enter the code with the full bill. The member earns points on the amount left to pay.

These coupons are separate from the birthday, spin, and offer coupons on the website.

The analytics workspace shows recorded spend, purchases, earned points, redeemed points, and member activity. Recorded spend covers qualifying purchases in the loyalty ledger. It does not represent all café sales.

The website studio and loyalty workspace use separate accounts. Website stamp cards and NFC point balances remain separate. This release does not merge identities or balances.

A loyalty card can also store the public website link. Staff write the link after they register a member, or from the profile of the member. The option shows only in Chrome on an Android phone with NFC. It does not change the card ID. The link is `site.url` in `frontend/src/lib/site.js`.

## Isolated demo

Use separate files for the website preview and loyalty demo. Disable scheduled messages during a local preview.

```sh
cd backend
DATABASE_URL=sqlite:///data/website-preview.sqlite3 \
ENABLE_SCHEDULED_JOBS=false \
LOYALTY_DATABASE_URL=sqlite:///data/demo.sqlite3 \
LOYALTY_DEMO_MODE=true \
.venv/bin/uvicorn main:app --host 127.0.0.1 --port 8001
```

Select **Explore the demo** on the staff sign-in page. The demo uses sample members and illustrative reward rules. Real workspaces do not expose this action.

## Menu and content

The menu contains 67 entries from the ten supplied pages. The source pages remain in `frontend/public/assets/menu/`. The catalogue is `backend/menu_catalogue.json`.

The first startup imports this menu release. It hides previous menu entries without deleting them. Later startups preserve administrator edits. Back up the website database before the first production startup.

The menu supports sections, dietary labels, bestsellers, spicy dishes, price requests, and size or flavor options. The Special Kit displays **Ask at the counter**.

The founder section names Sourabh and describes the supplied art, food, and music direction. It contains no invented quotation or biography.

The sketchbook saves a drawing on the current device. It supports undo, redo, erasing, brush width, colors, and PNG downloads. Sketches are not uploaded.

The website uses the existing FP mark as its favicon. Instagram and WhatsApp use icons from Simple Icons.

Photos in `frontend/public/assets/photos/` come from the original public website. `docs/photo-sources.json` records each source. The gallery uses these photos when the database has no gallery entries. Uploaded menu photos take priority over bundled food photos.

Uploads use the configured Supabase bucket when available. Otherwise, they use `backend/uploads/`. Preserve that directory on the production server.

## Production build

```sh
cd frontend
npm ci
npm run build
```

Start the backend after the build. It serves the frontend, menu images, and API from one origin.

Use HTTPS and `LOYALTY_COOKIE_SECURE=true` in production. Set `LOYALTY_ALLOWED_HOSTS` to the deployment hosts. Preserve both databases and the uploads directory. Keep demo mode disabled for real customer data.

## Deployment

Vercel serves the website. Render runs the backend, which includes the loyalty service. Vercel forwards `/api`, `/loyalty-api`, and `/uploads` to Render, so the browser uses one address. The staff cookie and the origin check need this.

Set `BACKEND_URL` on Vercel to select the backend. Without it, `frontend/vercel.mjs` uses the old live backend.

The website uses `www.fourthplace.cafe`. On Vercel, redirect `fourthplace.cafe` to it. Every other address sends a `noindex` header, so search engines ignore it.

Set these values on Render for the live loyalty service:

| Variable | Value |
| --- | --- |
| `LOYALTY_COOKIE_SECURE` | `true` |
| `LOYALTY_ALLOWED_HOSTS` | The Render host, for example `["fourthplace.onrender.com"]` |
| `LOYALTY_ALLOWED_ORIGINS` | The website address, for example `["https://www.fourthplace.cafe"]` |
| `LOYALTY_DATABASE_URL` | Optional. A separate PostgreSQL database |
| `LOYALTY_ADMIN_USERNAME` | The username of the first administrator |
| `LOYALTY_ADMIN_PASSWORD` | The password of the first administrator, at least 12 characters |

The loyalty service uses the PostgreSQL server in `DATABASE_URL` when `LOYALTY_DATABASE_URL` is empty. Its tables stay in a private `loyalty` schema. On Render, the backend does not start with a temporary SQLite file for loyalty, because each restart deletes that file.

The server creates the first administrator when there are no staff accounts. Later changes to these two values do not change the account.

`render.yaml` describes the backend for the Vercel website. It uses real staff accounts and a PostgreSQL database on Supabase.

The free preview server stops after 15 minutes without visitors. The first request then fails while the server starts. `frontend/src/lib/server.js` waits for the server, and then sends a read again. It sends a change only once, so a purchase cannot repeat.

### Database

Supabase hosts the database and the uploaded images. Its free plan pauses a project after a week without activity. If that occurs, select **Resume project** in the Supabase dashboard.

1. Create a Supabase project in the **Southeast Asia (Singapore)** region. Use only letters and digits in the database password.
2. Under **Integrations > Data API**, set **Enable Data API** to off. The website does not use this API.
3. Under **Storage**, create a public bucket with the name `fourthplace-uploads`.
4. Select **Connect**, then copy the **Session pooler** address. It uses port `5432`. Render cannot use the direct address, because that address needs IPv6.
5. Add `?sslmode=require` to the end of the address.
6. On Render, set `DATABASE_URL` to this address.
7. On Render, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. This key gives full access to the project, so set it only on Render.
8. On Render, delete `LOYALTY_DATABASE_URL`. If you keep it, loyalty continues to use the old database.
9. Deploy the backend.

The first startup creates the tables, the menu, and the two administrators. It does not copy data from an earlier database.

Each startup also enables row level security on the website tables. The public keys of Supabase then cannot read them, even if the Data API is on.

The free plan accepts 15 connections through the session pooler. `POSTGRES_POOL` in `backend/loyalty/db.py` keeps one server at six connections. Two servers overlap during a deployment.

### Backups

The free plan has no backups. Save a copy each day on a private computer. Do not store a backup in this public repository or in its GitHub Actions. A backup contains customer data.

The script needs `pg_dump` 17 or later. It saves the database, but not the uploaded images.

```sh
BACKUP_DATABASE_URL='the session pooler address' scripts/backup-database.sh ~/FourthPlaceBackups
```

The script deletes its own backups after 30 days. To restore a backup, create a new Supabase project and use its address. Restore before the backend starts with that project.

```sh
pg_restore --clean --if-exists --no-owner --no-privileges --exit-on-error --dbname='the new address' ~/FourthPlaceBackups/FILE.dump
```

## Checks

```sh
cd backend
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m pytest tests -q
.venv/bin/ruff check loyalty tests/test_management.py tests/test_menu_catalogue.py
```

```sh
cd frontend
node --test src/lib/*.test.js
npm run build
npm audit
```

The tests cover authorization, sessions, CSRF, idempotency, duplicate receipts, concurrent redemption, card replacement, earning rules, coupons, analytics, and menu imports.

See [the website analysis](docs/website-analysis.md) for the implementation decisions.
