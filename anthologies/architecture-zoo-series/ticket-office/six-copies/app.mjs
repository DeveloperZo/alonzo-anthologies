import { EventRepository } from './repositories/event.mjs';
import { HoldRepository } from './repositories/hold.mjs';
import { TicketRepository } from './repositories/ticket.mjs';
import { EventService } from './services/event.mjs';
import { HoldService } from './services/hold.mjs';
import { TicketService } from './services/ticket.mjs';
import { ReportService } from './services/report.mjs';
import { EventController } from './controllers/event.mjs';
import { SeatController } from './controllers/seat.mjs';
import { HoldController } from './controllers/hold.mjs';
import { TicketController } from './controllers/ticket.mjs';
import { ReportController } from './controllers/report.mjs';

export function createApp({ payments, clock }) {
  const eventRepo = new EventRepository();
  const holdRepo = new HoldRepository();
  const ticketRepo = new TicketRepository();

  const eventService = new EventService(eventRepo, ticketRepo, payments, clock);
  const holdService = new HoldService(holdRepo, eventRepo, clock);
  const ticketService = new TicketService(ticketRepo, holdRepo, eventRepo, payments, clock);
  const reportService = new ReportService(ticketRepo, eventRepo);

  const eventController = new EventController(eventService);
  const seatController = new SeatController(eventService);
  const holdController = new HoldController(holdService);
  const ticketController = new TicketController(ticketService);
  const reportController = new ReportController(reportService);

  return {
    async handle({ method, path, query, body }) {
      try {
        await holdService.releaseExpired();
        if (method === 'POST' && path === '/events') {
          return await eventController.create(body);
        }
        if (method === 'GET' && path === '/events') {
          return await eventController.list();
        }
        const seatsMatch = path.match(/^\/events\/([^/]+)\/seats$/);
        if (method === 'GET' && seatsMatch) {
          return await seatController.list(seatsMatch[1]);
        }
        if (method === 'POST' && path === '/holds') {
          return await holdController.create(body);
        }
        if (method === 'POST' && path === '/tickets') {
          return await ticketController.create(body);
        }
        const ticketMatch = path.match(/^\/tickets\/([^/]+)$/);
        if (method === 'GET' && ticketMatch) {
          return await ticketController.get(ticketMatch[1]);
        }
        const refundQuoteMatch = path.match(/^\/tickets\/([^/]+)\/refund-quote$/);
        if (method === 'GET' && refundQuoteMatch) {
          return await ticketController.refundQuote(refundQuoteMatch[1]);
        }
        const cancelTicketMatch = path.match(/^\/tickets\/([^/]+)\/cancel$/);
        if (method === 'POST' && cancelTicketMatch) {
          return await ticketController.cancel(cancelTicketMatch[1]);
        }
        const buyerMatch = path.match(/^\/buyers\/([^/]+)\/tickets$/);
        if (method === 'GET' && buyerMatch) {
          return await ticketController.getByBuyer(buyerMatch[1]);
        }
        const cancelEventMatch = path.match(/^\/events\/([^/]+)\/cancel$/);
        if (method === 'POST' && cancelEventMatch) {
          return await eventController.cancel(cancelEventMatch[1]);
        }
        if (method === 'GET' && path === '/reports/sales') {
          return await reportController.sales(query);
        }
        return { status: 404, body: { error: 'Not Found' } };
      } catch (err) {
        if (err.status) {
          return { status: err.status, body: { error: err.message } };
        }
        throw err;
      }
    }
  };
}
