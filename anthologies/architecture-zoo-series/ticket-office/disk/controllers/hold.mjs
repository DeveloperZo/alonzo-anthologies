import { BadRequestError } from '../services/errors.mjs';

export class HoldController {
  constructor(holdService) {
    this.holdService = holdService;
  }

  async create(body) {
    if (!body || !body.eventId || !body.seatId || !body.buyer) {
      throw new BadRequestError('Missing fields');
    }
    const hold = await this.holdService.create(body);
    return { status: 201, body: hold };
  }
}
