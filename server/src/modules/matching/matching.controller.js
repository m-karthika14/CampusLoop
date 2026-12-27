import { searchMatches } from './matching.service.js';

export const matchingController = {
  async search(req, res) {
    const result = await searchMatches({ requester: req.user, ...req.body });
    res.json({ success: true, data: result });
  },
};
