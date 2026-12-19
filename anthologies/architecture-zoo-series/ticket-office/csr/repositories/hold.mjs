export class HoldRepository {
  constructor() {
    this.holds = new Map();
  }

  async save(hold) {
    this.holds.set(hold.id, hold);
  }

  async findById(id) {
    return this.holds.get(id) || null;
  }

  async delete(id) {
    this.holds.delete(id);
  }

  async findAll() {
    return Array.from(this.holds.values());
  }
}
