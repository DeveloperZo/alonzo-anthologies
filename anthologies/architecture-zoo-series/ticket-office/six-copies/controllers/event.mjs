import { BadRequestError } from '../services/errors.mjs';

export class EventController {
  constructor(eventService) {
    this.eventService = eventService;
  }

  async create(body) {
    if (!body || !body.name || !body.startsAt || !Array.isArray(body.seats) || !body.seats.length) {
      throw new BadRequestError('Missing fields');
    }
    if (typeof body.startsAt !== 'string' || isNaN(new Date(body.startsAt).getTime())) {
      throw new BadRequestError('Invalid startsAt');
    }
    for (const seat of body.seats) {
      if (!seat || !seat.id || !Number.isInteger(seat.price) || seat.price < 0) {
        throw new BadRequestError('Invalid seat');
      }
    }
    const event = await this.eventService.create(body);
    return { status: 201, body: { id: event.id } };
  }

  async list() {
    const events = await this.eventService.listActive();
    return { status: 200, body: events };
  }

  async cancel(id) {
    const result = await this.eventService.cancel(id);
    return { status: 200, body: result };
  }
}
