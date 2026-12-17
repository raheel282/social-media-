# Social feed

A social app built with Express, EJS and MongoDB. Users can update profiles, send friend requests, publish posts and join conversations through comments and likes.

## Run locally

Use Node.js 22 and a local MongoDB instance. The models connect to the `miniproject` database.

```sh
npm ci
cp .env.example .env
```

Set `JWT_SECRET` in `.env` to a new random value generated with `openssl rand -hex 32`. To test password reset emails, set `MAIL_USER` to the Gmail sender address and `MAIL_PASSWORD` to its app password.

```sh
node --env-file=.env main.js
```

Open [localhost:3000](http://localhost:3000) to register or [sign in](http://localhost:3000/login).
