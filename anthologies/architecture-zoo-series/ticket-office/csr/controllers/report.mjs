import { BadRequestError } from '../services/errors.mjs';

export class ReportController {
  constructor(reportService) {
    this.reportService = reportService;
  }

  async sales(query) {
    if (!query || !query.eventId) {
      throw new BadRequestError('Missing eventId');
    }
    const report = await this.reportService.sales(query.eventId);
    return { status: 200, body: report };
  }
}
