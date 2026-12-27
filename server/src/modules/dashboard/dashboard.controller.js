import { toRequestSummary } from '../requests/request.dto.js';
import { toNotification } from '../notifications/notification.dto.js';
import { buildDashboardSummary } from './dashboard.service.js';

export const dashboardController = {
  async summary(req, res) {
    const { summary, incoming, upcoming, recent } = await buildDashboardSummary(req.user._id);
    const userId = String(req.user._id);

    res.json({
      success: true,
      data: {
        ...summary,
        incoming: incoming.map(toRequestSummary),
        // `role` tells the page whether this is something the student is borrowing or lending.
        upcoming: upcoming.map((request) => ({
          ...toRequestSummary(request),
          role: String(request.borrower._id) === userId ? 'borrowing' : 'lending',
        })),
        recent: recent.map(toNotification),
      },
    });
  },
};
