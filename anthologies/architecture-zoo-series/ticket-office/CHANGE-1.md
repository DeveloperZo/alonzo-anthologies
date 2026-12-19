# Change 1: the refund rule

The buyer no longer gets everything back.

- Cancelling 7 days or more before the event starts refunds the seat price.
- Cancelling at least 24 hours but less than 7 days before refunds half the seat price, rounded to the nearest cent.
- Cancelling less than 24 hours before refunds nothing. The cancellation still goes through, the seat is free again, and the payment service is not called.
- The booking fee is never refunded to a buyer who cancels.
- When the organizer cancels, every buyer still gets the total back.

The refund quote and the sales report must agree with what was actually refunded.

Run the tests with `node tests/behavior.mjs csr-change-1/app.mjs tiered`.
