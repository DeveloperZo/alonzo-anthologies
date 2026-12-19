export class EventRepository {
  constructor() {
    this.events = new Map();
  }

  async save(event) {
    this.events.set(event.id, event);
  }

  async findById(id) {
    return this.events.get(id) || null;
  }

  async findAllActive(clock) {
    const now = clock.now();
    const active = [];
    for (const event of this.events.values()) {
      if (event.cancelled) continue;
      if (new Date(event.startsAt) <= now) continue;
      active.push(event);
    }
    active.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    return active;
  }
}
