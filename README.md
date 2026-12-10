# ForexLedger

Expense and subscription tracker for spending in more than one currency. Each expense is saved in the currency it was paid in, together with the exchange rate of that day, so old totals don't change when rates move.

- Front end: React, Vite, TypeScript, Tailwind CSS, TanStack Query, React Router
- Back end: NestJS, MongoDB with Mongoose
- Exchange rates: [Frankfurter](https://frankfurter.dev) (only the back end calls it)

## Features

- A home currency is picked on first run. All totals are shown in it, and it can be changed later in Settings.
- Expenses in 154 currencies, listed by month, with add, edit and delete.
- Weekly, monthly and yearly subscriptions. Each charge is added as an expense on its billing date, also when the back end was off that day.
- An estimate of each subscription's next charge in the home currency.
- A dashboard with the month's totals per category and per subscription.
- Works on phones.

## Run with Docker

Needs [Docker](https://docs.docker.com/get-docker/) with Docker Compose.

```bash
git clone https://github.com/muhabme/forex-ledger.git forexledger
cd forexledger
docker compose up --build
```

The app is then on <http://localhost:8080>. The first build takes a few minutes. `docker compose down` stops everything, `docker compose down -v` also deletes the database.

## Run locally

Needs Node.js 24 (`nvm use` reads `.nvmrc`) and MongoDB 8.0. MongoDB can run in Docker:

```bash
docker run -d --name forexledger-mongo -p 27017:27017 mongo:8.0
```

Back end, on <http://localhost:3000>:

```bash
cp .env.example backend/.env
cd backend
npm install
npm run start:dev
```

Front end, on <http://localhost:5173> (Vite forwards `/api` to the back end):

```bash
cd frontend
npm install
npm run dev
```

## API

All endpoints are under `/api`. Swagger docs are at `/api/docs` (<http://localhost:8080/api/docs> with Docker).

| Endpoint                                                            | What it does                                    |
| ------------------------------------------------------------------- | ----------------------------------------------- |
| `GET /health`                                                       | Checks the API and the database                 |
| `GET /currencies`                                                   | Supported currencies                            |
| `GET, PUT /settings`                                                | Get or change the home currency                 |
| `GET, POST /categories`, `PATCH, DELETE /categories/:id`            | Categories                                      |
| `GET /expenses?month=&categoryId=`                                  | Expenses of a month                             |
| `POST /expenses`, `GET, PATCH, DELETE /expenses/:id`                | Single expenses                                 |
| `GET, POST /subscriptions`, `GET, PATCH, DELETE /subscriptions/:id` | Subscriptions, the list includes the estimate   |
| `GET /summary?month=`                                               | Totals of a month per category and subscription |

Amounts are whole numbers in the currency's smallest unit, so EUR 12.50 is `1250` and JPY 980 is `980`. Dates are `YYYY-MM-DD`.

The front end has no page for categories yet. Eleven default categories are created on first start, and they can be changed through the API.

## Tests

Back end, with Jest. The API tests start an in-memory MongoDB and use a fake Frankfurter, so nothing else has to run:

```bash
cd backend
npm test           # unit tests
npm run test:e2e   # API tests
```

Front end, with Vitest and Testing Library:

```bash
cd frontend
npm test
```

Both apps also have `npm run lint` (ESLint) and `npm run format` (Prettier).

## Project structure

```text
forexledger/
|-- docker-compose.yml   # MongoDB, back end, front end (nginx)
|-- backend/
|   |-- src/
|   |   |-- lib/         # money conversion, validation rules, helpers
|   |   `-- modules/     # one Nest module per feature
|   `-- tests/           # API tests
`-- frontend/
    `-- src/
        |-- api/         # fetch client and TanStack Query hooks
        |-- pages/
        |-- components/
        `-- lib/         # formatting and amount helpers
```

## Notes

- Money is never calculated with floats. Amounts are integers, rates are kept as strings and the conversion uses `BigInt`. With floats `625 * 1.0856` gives 678.4999... instead of 678.5. The result is rounded once, half away from zero.
- Rates are saved in the database once fetched, so the same day isn't fetched twice. Today's rate isn't saved because it can still change during the day.
- If Frankfurter is down, the last saved rate is used and the expense is marked as provisional. A job checks every hour and replaces those rates when Frankfurter is back.
- Changing the home currency converts every expense again at the rate of its own day.
- Subscriptions are charged when they are saved, every night at midnight UTC, and when the back end starts. A subscription on the 31st is charged on the last day of shorter months.
- Dates are stored as UTC days. One day ahead of UTC is accepted, because in time zones like UTC+2 it's already the next day there.

## Changes from the original brief

- The front end uses Vitest instead of Jest, because it works with the Vite config without extra setup. The back end still uses Jest.

## Credits

Logo and settings icon: [coins](https://github.com/phosphor-icons/core/blob/main/raw/regular/coins.svg) and [gear](https://github.com/phosphor-icons/core/blob/main/raw/regular/gear.svg) from [Phosphor Icons](https://github.com/phosphor-icons/core) (MIT).
