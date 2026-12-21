import { hasStarted } from './started.mjs';
import { NotFoundError, ConflictError } from './errors.mjs';

export class EventService {
  constructor(repo, ticketRepo, payments, clock) {
    this.repo = repo;
    this.ticketRepo = ticketRepo;
    this.payments = payments;
    this.clock = clock;
  }

  async create({ name, startsAt, seats }) {
    const event = {
      id: crypto.randomUUID(),
      name,
      startsAt,
      seats: seats.map(s => ({ ...s, status: 'free' })),
      cancelled: false
    };
    await this.repo.save(event);
    return event;
  }

  async listActive() {
    const events = await this.repo.findAllActive(this.clock);
    return events.map(e => {
      const seatsLeft = e.seats.filter(s => s.status === 'free').length;
      return {
        id: e.id,
        name: e.name,
        startsAt: e.startsAt,
        seatsLeft
      };
    });
  }

  async getSeats(eventId) {
    const event = await this.repo.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');
    return event.seats.map(s => ({
      id: s.id,
      price: s.price,
      status: s.status
    }));
  }

  async cancel(eventId) {
    const event = await this.repo.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');
    if (event.cancelled) throw new ConflictError('Event already cancelled');
    if (hasStarted(event, this.clock.now())) throw new ConflictError('Event has started');

    event.cancelled = true;
    await this.repo.save(event);

    const tickets = await this.ticketRepo.findByEventId(eventId);
    let refundedTotal = 0;
    let cancelledCount = 0;

    for (const ticket of tickets) {
      if (ticket.status === 'valid') {
        await this.payments.refund({ chargeId: ticket.chargeId, amount: ticket.total });
        ticket.status = 'cancelled';
        ticket.refunded = ticket.total;
        await this.ticketRepo.save(ticket);
        refundedTotal += ticket.total;
        cancelledCount++;
      }
    }

    return { tickets: cancelledCount, refunded: refundedTotal };
  }
}
