# Ticket office: behavior

A program that sells seats for live events. All money is in integer cents. All times are ISO 8601 strings in UTC.

`createApp({ payments, clock })` returns an object with `async handle({ method, path, query, body })`, which resolves to `{ status, body }`.

- `payments.charge({ token, amount })` resolves to `{ chargeId }` or throws an Error whose `declined` property is true.
- `payments.refund({ chargeId, amount })` resolves to `{ refundId }`.
- `clock.now()` returns a Date.

Data is kept in memory and belongs to one app instance. Errors have the body `{ error: string }`. Unknown paths and unknown ids give 404. Missing or malformed fields give 400.

| Request | Result |
| --- | --- |
| `POST /events` `{ name, startsAt, seats: [{ id, price }] }` | 201 `{ id }` |
| `GET /events` | 200, events that have not started and are not cancelled, earliest first: `[{ id, name, startsAt, seatsLeft }]`. `seatsLeft` counts free seats |
| `GET /events/:id/seats` | 200 `[{ id, price, status }]`, status is `free`, `held` or `sold`, in the order the seats were given |
| `POST /holds` `{ eventId, seatId, buyer }` | 201 `{ id, expiresAt }`. A hold lasts 10 minutes, then the seat is free again. 409 if the seat is not free, or the event has started or is cancelled |
| `POST /tickets` `{ holdId, cardToken }` | Charges the seat price plus a booking fee of 10 percent of the price, rounded to the nearest cent. 201 `{ id, total }`. 410 if the hold has expired. 409 if the event has started or is cancelled. 402 if the card is declined, and the hold is kept |
| `GET /tickets/:id` | 200 `{ id, eventId, eventName, seatId, buyer, status, price, fee, total }`, status is `valid` or `cancelled` |
| `GET /buyers/:buyer/tickets` | 200, that buyer's tickets in the same form, oldest first |
| `GET /tickets/:id/refund-quote` | 200 `{ amount }`, what the buyer would get back by cancelling now. 409 if the ticket cannot be cancelled |
| `POST /tickets/:id/cancel` | The buyer cancels. The total paid is refunded and the seat is free again. 200 `{ refunded }`. 409 if the event has started or the ticket is already cancelled |
| `POST /events/:id/cancel` | The organizer cancels. Every valid ticket is cancelled and its total refunded. 200 `{ tickets, refunded }`, a count and a sum. 409 if the event has started or is already cancelled |
| `GET /reports/sales` with query `{ eventId }` | 200 `{ sold, gross, fees, refunded, net }`. `sold` counts every ticket ever sold for the event, `gross` sums their totals, `fees` sums their fees, `refunded` sums refunds, `net` is gross minus refunded |
