import { BadRequestError } from '../services/errors.mjs';

export class TicketController {
  constructor(ticketService) {
    this.ticketService = ticketService;
  }

  async create(body) {
    if (!body || !body.holdId || !body.cardToken) {
      throw new BadRequestError('Missing fields');
    }
    const ticket = await this.ticketService.create(body);
    return { status: 201, body: ticket };
  }

  async get(id) {
    const ticket = await this.ticketService.get(id);
    return { status: 200, body: ticket };
  }

  async getByBuyer(buyer) {
    const tickets = await this.ticketService.getByBuyer(buyer);
    return { status: 200, body: tickets };
  }

  async refundQuote(id) {
    const quote = await this.ticketService.refundQuote(id);
    return { status: 200, body: quote };
  }

  async cancel(id) {
    const result = await this.ticketService.cancel(id);
    return { status: 200, body: result };
  }
}
