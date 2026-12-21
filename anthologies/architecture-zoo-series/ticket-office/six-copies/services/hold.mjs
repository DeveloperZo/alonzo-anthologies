import { NotFoundError, ConflictError } from './errors.mjs';

const LATE = 15 * 60 * 1000;

export class HoldService {
  constructor(repo, eventRepo, clock) {
    this.repo = repo;
    this.eventRepo = eventRepo;
    this.clock = clock;
  }

  async create({ eventId, seatId, buyer }) {
    const event = await this.eventRepo.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');
    if (event.cancelled) throw new ConflictError('Event is cancelled');
    if (new Date(event.startsAt).getTime() + LATE <= this.clock.now()) throw new ConflictError('Event has started');

    const seat = event.seats.find(s => s.id === seatId);
    if (!seat) throw new NotFoundError('Seat not found');
    if (seat.status !== 'free') throw new ConflictError('Seat not free');

    const hold = {
      id: crypto.randomUUID(),
      eventId,
      seatId,
      buyer,
      expiresAt: new Date(this.clock.now().getTime() + 10 * 60 * 1000).toISOString(),
      createdAt: this.clock.now().toISOString()
    };

    seat.status = 'held';
    await this.eventRepo.save(event);
    await this.repo.save(hold);

    return { id: hold.id, expiresAt: hold.expiresAt };
  }

  // An expired hold is kept, so that a late purchase can be told it expired.
  async releaseExpired() {
    const now = this.clock.now();
    for (const hold of await this.repo.findAll()) {
      if (hold.released || new Date(hold.expiresAt) > now) continue;
      const event = await this.eventRepo.findById(hold.eventId);
      event.seats.find(s => s.id === hold.seatId).status = 'free';
      await this.eventRepo.save(event);
      hold.released = true;
      await this.repo.save(hold);
    }
  }
}
