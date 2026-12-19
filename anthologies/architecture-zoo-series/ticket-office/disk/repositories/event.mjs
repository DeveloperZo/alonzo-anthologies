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

export class EventRepository {
  constructor() {
    this.file = open('events');
  }

  async save(event) {
    const rows = this.file.read();
    rows[event.id] = event;
    this.file.write(rows);
  }

  async findById(id) {
    return this.file.read()[id] || null;
  }

  async findAllActive(clock) {
    const now = clock.now();
    const active = [];
    for (const event of Object.values(this.file.read())) {
      if (event.cancelled) continue;
      if (new Date(event.startsAt) <= now) continue;
      active.push(event);
    }
    active.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    return active;
  }
}
