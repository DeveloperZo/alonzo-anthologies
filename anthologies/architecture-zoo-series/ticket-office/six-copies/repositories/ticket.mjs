export class TicketRepository {
  constructor() {
    this.tickets = new Map();
  }

  async save(ticket) {
    this.tickets.set(ticket.id, ticket);
  }

  async findById(id) {
    return this.tickets.get(id) || null;
  }

  async findByBuyer(buyer) {
    const result = [];
    for (const ticket of this.tickets.values()) {
      if (ticket.buyer === buyer) {
        result.push(ticket);
      }
    }
    result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return result;
  }

  async findByEventId(eventId) {
    const result = [];
    for (const ticket of this.tickets.values()) {
      if (ticket.eventId === eventId) {
        result.push(ticket);
      }
    }
    return result;
  }
}
