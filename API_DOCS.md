# PeerPath API

Base URL: `http://localhost:5000/api`

Protected routes need this header: `Authorization: Bearer <token>`

Every error looks like this: `{ "message": "..." }`

## Running the server

```bash
cd server
npm install
cp .env.example .env   # then fill in MONGO_URI and JWT_SECRET
npm run dev
npm test
```

`MONGO_URI` must be Atlas or a local replica set, because bookings use transactions.
The first `npm test` downloads a temporary MongoDB. If the download is blocked, set `MONGO_URI_TEST` in `.env` to a separate database with "test" in its name. The tests delete everything in it.

## Ready (day 1, Arvin)

| Method | Route | Body | Returns |
|---|---|---|---|
| GET | `/health` | | `{ status: "ok" }` |
| POST | `/availability` | `{ skillName, location, date, startTime, duration }` | 201, the new slot |
| GET | `/availability/:mentorId` | | `{ mentor, slots }`, only free future slots |
| POST | `/bookings` | `{ availabilityId, note }` | 201, the booking with its `slot` |

- `date` is `YYYY-MM-DD` and `startTime` is `HH:mm`.
- `duration` is the number 30, 45 or 60. The server calculates `endTime`.
- `location` is `Online`, `In-Person` or `Room`.
- `skillName` must be one of the mentor's own `mySkills`.
- `409` means the time is already taken.

### Booking rules

- A slot is locked (`isBooked: true`) as soon as somebody books it.
- A booking costs 1 credit. The credit moves when the class is completed, not when it is booked.
- Open bookings (pending or accepted) reserve their credits, so 3 credits means 3 open bookings at most.
- Day 2: rejecting a booking must set `isBooked` back to `false`.

## Auth and users (Taha)

The frontend already calls these: `POST /auth/register`, `GET /auth/verify/:token`, `POST /auth/login` with `{ identifier, password }`, `GET /users/me` and `PUT /users/me`.

- Add the routes in `server/app.js`. The lines are there as comments.
- Create the login token with `signToken(user._id)` from `utils/token.js`.
- Protect routes with `middlewares/auth.js`. It puts the logged in user in `req.user`.
- `res.json(user)` removes `passwordHash` automatically. This does not work with `.lean()`.
- In `PUT /users/me`, only accept the profile fields. Never pass the whole `req.body` to the update, or users can change their own `role` or `timeCredits`.

## Links to the pages

- `/add-time`: mentor adds a free time
- `/get-time/:mentorId?skill=Data Structures`: learner picks a time. The mentor search on day 2 should link here.
