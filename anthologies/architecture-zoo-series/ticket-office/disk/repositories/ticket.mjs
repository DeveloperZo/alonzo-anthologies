import fs from 'node:fs';
import path from 'node:path';

const open = (name) => {
  const folder = process.env.TICKET_DATA || 'ticket-data';
  const file = path.join(folder, name + '.json');
  return {
    read: () => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}),
    write: (rows) => {
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(file, JSON.stringify(rows));
    }
  };
};

export class TicketRepository {
  constructor() {
    this.file = open('tickets');
  }

  async save(ticket) {
    const rows = this.file.read();
    rows[ticket.id] = ticket;
    this.file.write(rows);
  }

  async findById(id) {
    return this.file.read()[id] || null;
  }

  async findByBuyer(buyer) {
    const result = [];
    for (const ticket of Object.values(this.file.read())) {
      if (ticket.buyer === buyer) {
        result.push(ticket);
      }
    }
    result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return result;
  }

  async findByEventId(eventId) {
    const result = [];
    for (const ticket of Object.values(this.file.read())) {
      if (ticket.eventId === eventId) {
        result.push(ticket);
      }
    }
    return result;
  }
}
