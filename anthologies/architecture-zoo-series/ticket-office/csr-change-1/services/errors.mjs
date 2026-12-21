export class BadRequestError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.status = 404;
  }
}

export class ConflictError extends Error {
  constructor(message) {
    super(message);
    this.status = 409;
  }
}

export class GoneError extends Error {
  constructor(message) {
    super(message);
    this.status = 410;
  }
}

export class PaymentError extends Error {
  constructor(message) {
    super(message);
    this.status = 402;
  }
}
