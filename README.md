# Money Mind AI – Full-stack Expense Manager

A capstone-ready full-stack starter with a responsive frontend, Express backend, SQLite database, user authentication and expense-management APIs.

## Technology stack
- Frontend: HTML, CSS, JavaScript, Chart.js
- Backend: Node.js and Express
- Database: SQLite (`better-sqlite3`), stored locally in `data/money_mind.db`
- Authentication: bcrypt password hashing + JWT sessions

## Requirements
- Node.js 18 or later
- Visual Studio Code

## Run in VS Code (Windows)
1. Extract `Money-Mind-AI-FullStack.zip`.
2. Open the extracted folder in VS Code.
3. Open Terminal → New Terminal.
4. Run `npm.cmd install`
5. Copy `.env.example` to `.env`. Change `JWT_SECRET` to a long random secret.
6. Run `npm.cmd start`
7. Open `http://localhost:5000` in your browser.
8. Register a new account. Then add transactions, budgets and savings goals.

If PowerShell blocks `npm`, use `npm.cmd` as shown above.

## Database
The server creates the `data` folder and SQLite database automatically on first start. Tables:
- `users`
- `transactions`
- `budgets`
- `goals`

Each API query scopes records to the authenticated user. The database file is local to the computer running the server.

## API overview
- `POST /api/auth/register` – create account
- `POST /api/auth/login` – log in
- `GET /api/auth/me` – current user
- `GET/POST /api/transactions` – list/create transactions
- `PUT/DELETE /api/transactions/:id` – update/delete transaction
- `GET/POST/DELETE /api/budgets` – list/upsert/remove budgets
- `GET/POST /api/goals` – list/create goals
- `PATCH /api/goals/:id/contribute` – add savings
- `DELETE /api/goals/:id` – delete goal
- `GET /api/health` – server/database health check

## Capstone notes and limitations
- This is a local development app. SQLite is a real database, but it is stored on the server computer and is not cloud-hosted.
- The insights page uses rule-based calculations from transaction data. It is not a live generative AI integration. A real AI integration should be called from a secured backend and must not expose API keys in browser code.
- Before public deployment, use a strong unique `JWT_SECRET`, HTTPS, secure production configuration, rate limiting, validation, backups and privacy/security review.
- Chart.js and Google Fonts are loaded from CDNs, so those visual assets need internet access.
