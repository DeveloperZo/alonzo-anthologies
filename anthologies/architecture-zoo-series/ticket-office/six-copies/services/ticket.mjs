import { NotFoundError, ConflictError, GoneError, PaymentError } from './errors.mjs';

const DAY = 24 * 60 * 60 * 1000;

const LATE = 15 * 60 * 1000;

export class TicketService {
  constructor(repo, holdRepo, eventRepo, payments, clock) {
    this.repo = repo;
    this.holdRepo = holdRepo;
    this.eventRepo = eventRepo;
    this.payments = payments;
    this.clock = clock;
  }

  async create({ holdId, cardToken }) {
    const hold = await this.holdRepo.findById(holdId);
    if (!hold) throw new NotFoundError('Hold not found');
    if (new Date(hold.expiresAt) <= this.clock.now()) throw new GoneError('Hold expired');

    const event = await this.eventRepo.findById(hold.eventId);
    if (event.cancelled) throw new ConflictError('Event is cancelled');
    if (new Date(event.startsAt).getTime() + LATE <= this.clock.now()) throw new ConflictError('Event has started');
    const seat = event.seats.find(s => s.id === hold.seatId);

    const price = seat.price;
    const fee = Math.round(price * 0.1);
    const total = price + fee;

    let chargeId;
    try {
      const chargeResult = await this.payments.charge({ token: cardToken, amount: total });
      chargeId = chargeResult.chargeId;
    } catch (err) {
      if (err.declined) {
        throw new PaymentError('Card declined');
      }
      throw err;
    }

    const ticket = {
      id: crypto.randomUUID(),
      eventId: hold.eventId,
      seatId: hold.seatId,
      buyer: hold.buyer,
      status: 'valid',
      price,
      fee,
      total,
      chargeId,
      createdAt: this.clock.now().toISOString()
    };

    seat.status = 'sold';
    await this.eventRepo.save(event);
    await this.repo.save(ticket);
    await this.holdRepo.delete(holdId);

    return { id: ticket.id, total };
  }

  async get(id) {
    const ticket = await this.repo.findById(id);
    if (!ticket) throw new NotFoundError('Ticket not found');
    return this.toView(ticket);
  }

  async getByBuyer(buyer) {
    const tickets = await this.repo.findByBuyer(buyer);
    return Promise.all(tickets.map(ticket => this.toView(ticket)));
  }

  async toView(ticket) {
    const event = await this.eventRepo.findById(ticket.eventId);
    return {
      id: ticket.id,
      eventId: ticket.eventId,
      eventName: event.name,
      seatId: ticket.seatId,
      buyer: ticket.buyer,
      status: ticket.status,
      price: ticket.price,
      fee: ticket.fee,
      total: ticket.total
    };
  }

  async refundQuote(id) {
    const ticket = await this.repo.findById(id);
    if (!ticket) throw new NotFoundError('Ticket not found');
    if (ticket.status !== 'valid') throw new ConflictError('Ticket not valid');

    const event = await this.eventRepo.findById(ticket.eventId);
    if (!event) throw new NotFoundError('Event not found');
    if (event.cancelled) throw new ConflictError('Event cancelled');
    if (new Date(event.startsAt) <= this.clock.now()) throw new ConflictError('Event has started');

    return { amount: this.refundAmount(ticket, event) };
  }

  async cancel(id) {
    const ticket = await this.repo.findById(id);
    if (!ticket) throw new NotFoundError('Ticket not found');
    if (ticket.status !== 'valid') throw new ConflictError('Ticket not valid');

    const event = await this.eventRepo.findById(ticket.eventId);
    if (!event) throw new NotFoundError('Event not found');
    if (event.cancelled) throw new ConflictError('Event cancelled');
    if (new Date(event.startsAt) <= this.clock.now()) throw new ConflictError('Event has started');

    const refunded = this.refundAmount(ticket, event);
    if (refunded > 0) {
      await this.payments.refund({ chargeId: ticket.chargeId, amount: refunded });
    }

    ticket.status = 'cancelled';
    ticket.refunded = refunded;
    await this.repo.save(ticket);

    const seat = event.seats.find(s => s.id === ticket.seatId);
    if (seat) {
      seat.status = 'free';
      await this.eventRepo.save(event);
    }

    return { refunded };
  }

  refundAmount(ticket, event) {
    const timeLeft = new Date(event.startsAt) - this.clock.now();
    if (timeLeft >= 7 * DAY) return ticket.price;
    if (timeLeft >= DAY) return Math.round(ticket.price / 2);
    return 0;
  }
}
