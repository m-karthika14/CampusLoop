import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { toReview } from './review.dto.js';
import { createReview, listReviewsFor } from './review.service.js';

export const reviewController = {
  async create(req, res) {
    const review = await createReview(req.user._id, req.body);
    res.status(201).json({ success: true, data: { review: toReview(review) } });
  },

  async listForStudent(req, res) {
    const { studentId } = req.params;
    const exists = /^[a-f\d]{24}$/i.test(studentId) && (await User.exists({ _id: studentId, isActive: true }));
    if (!exists) throw new ApiError(404, 'Student not found', { code: 'NOT_FOUND' });

    const { reviews, rating, meta } = await listReviewsFor(studentId, req.validatedQuery);
    res.json({ success: true, data: { reviews: reviews.map(toReview), rating, ...meta } });
  },
};
