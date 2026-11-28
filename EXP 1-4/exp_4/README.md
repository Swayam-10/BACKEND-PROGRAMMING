# Experiment 3 - Express.js CRUD + ALTER

## Main JSON synchronization

Experiment 3 contains exactly two project-level JSON files:

- `data.json` — synchronized with `../exp_2/exp_2_testing/data.json`
- `alter.json` — ALTER data only

CREATE, UPDATE and DELETE write the resulting main data to both `data.json` files.

ALTER writes only to `alter.json` and never changes either main `data.json`.

## API

- `GET /api/data` — read/synchronize main data
- `POST /api/data` — CREATE
- `PUT /api/data/:id` — UPDATE
- `DELETE /api/data/:id` — DELETE
- `GET /api/alter` — read ALTER data
- `POST /api/alter` — ALTER using `customerId` in the request body
- `POST /api/alter/:id` — ALTER for a selected customer

## Run

```bash
npm install
npm start
```

Open `http://localhost:3000`.

Experiment 2 can still be run separately on port 4000. Its `/save` endpoint also mirrors its `data.json` into Experiment 3's `data.json`, so changes made from Experiment 2 are visible in Experiment 3.


## Experiment 4 - ReactJS Customer Update Counter

- `count.json` stores one counter entry per customer using `id`, `name`, and `counter`.
- The UPDATE API increments the counter only when submitted customer details or rack configuration actually change.
- The UPDATE page displays the selected customer's count using the ReactJS component in `app.jsx`.
- CREATE, ALTER, and the existing rack configurator behavior remain as in Experiment 3.
- DELETE also removes that customer's counter entry.
