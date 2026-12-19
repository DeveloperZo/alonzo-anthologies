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

export class HoldRepository {
  constructor() {
    this.file = open('holds');
  }

  async save(hold) {
    const rows = this.file.read();
    rows[hold.id] = hold;
    this.file.write(rows);
  }

  async findById(id) {
    return this.file.read()[id] || null;
  }

  async delete(id) {
    const rows = this.file.read();
    delete rows[id];
    this.file.write(rows);
  }

  async findAll() {
    return Object.values(this.file.read());
  }
}
