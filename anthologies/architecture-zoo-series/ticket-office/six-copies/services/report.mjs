import { NotFoundError } from './errors.mjs';

export class ReportService {
  constructor(ticketRepo, eventRepo) {
    this.ticketRepo = ticketRepo;
    this.eventRepo = eventRepo;
  }

  async sales(eventId) {
    const event = await this.eventRepo.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');

    const tickets = await this.ticketRepo.findByEventId(eventId);

    let sold = 0;
    let gross = 0;
    let fees = 0;
    let refunded = 0;

    for (const t of tickets) {
      sold++;
      gross += t.total;
      fees += t.fee;
      if (t.status === 'cancelled') refunded += t.refunded;
    }

    const net = gross - refunded;

    return { sold, gross, fees, refunded, net };
  }
}
