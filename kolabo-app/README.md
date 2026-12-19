# Kolabo app

Creators and small businesses agree deals in writing; Kolabo holds the payment until the post is approved.
Demonstration build: all people are invented and payments are simulated.

## Run it on your computer

Needs Node.js 24 or newer.

```bash
npm install
npm start          # then open http://localhost:3000 (staff: http://localhost:3000/admin)
```

The first start creates the database in `data/` with sample people. The generated passwords are saved in
`data/demo-password.txt` and `data/admin-password.txt`. Settings: see `.env.example`.

```bash
npm test
```

## What is where

| Folder | Contents |
|---|---|
| `rules/` | the business rules and the sample data |
| `screens/` | the pages, built on the server |
| `server/` | web server, sign-in, database, email |
| `public/` | the page shell, styles and the small browser script |
| `deploy/`, `docs/` | putting it on a server: [docs/DEPLOY.md](docs/DEPLOY.md) |

## Changed from the first plan

See [docs/DECISIONS.md](docs/DECISIONS.md).
