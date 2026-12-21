export class SeatController {
  constructor(eventService) {
    this.eventService = eventService;
  }

  async list(eventId) {
    const seats = await this.eventService.getSeats(eventId);
    return { status: 200, body: seats };
  }
}
