# Database storage

The website and NFC loyalty service use separate databases.

The website reads `DATABASE_URL`. Its default SQLite file is `backend/database/fourth_place.db` when the server starts in `backend`.

The loyalty service reads `LOYALTY_DATABASE_URL`. Its default SQLite file is `backend/data/loyalty.sqlite3`. Alembic stores its schema revisions in `backend/loyalty/migrations/`.

The website imports `backend/menu_catalogue.json` once per menu release. The importer hides previous menu entries without deleting them. Later startups preserve administrator edits.

Run `python ../database/seed.py` from the backend directory to import the menu manually. This command does not create accounts or sample customer records.

Back up both databases and `backend/uploads/` before deployment. Website membership and NFC membership remain separate. Do not copy balances between them without an approved account mapping.

For PostgreSQL, set the website URL to a psycopg2 URL and the loyalty URL to a psycopg URL. The current test run uses SQLite.
