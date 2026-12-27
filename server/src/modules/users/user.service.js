import mongoose from 'mongoose';

import { BorrowRequest } from '../../models/BorrowRequest.model.js';
import { Item } from '../../models/Item.model.js';
import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { paginationMeta } from '../../utils/pagination.js';
import { getRatingSummaries } from '../reviews/review.service.js';

const PUBLIC_FIELDS = 'name college department studyYear bio avatarUrl createdAt';
const PROFILE_ITEM_LIMIT = 50;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function updateProfile(user, changes) {
  user.set(changes);
  await user.save();
  return user;
}

export async function listStudents({ page, limit, search, department, studyYear }) {
  const filter = { isActive: true };
  if (department) filter.department = department;
  if (studyYear) filter.studyYear = studyYear;
  if (search) {
    // Escaped: the search box is text to find, never a pattern to run.
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { college: pattern }, { department: pattern }];
  }

  const [students, total, departments] = await Promise.all([
    User.find(filter)
      .select(PUBLIC_FIELDS)
      .collation({ locale: 'en', strength: 2 })
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
    User.distinct('department', { isActive: true, department: { $nin: [null, ''] } }),
  ]);

  const sortedDepartments = departments.sort((a, b) => a.localeCompare(b));
  const ratings = await getRatingSummaries(students.map((student) => student._id));
  return { students, ratings, departments: sortedDepartments, meta: paginationMeta({ page, limit, total }) };
}

export async function getStudentProfile(studentId) {
  const notFound = () => new ApiError(404, 'Student not found', { code: 'NOT_FOUND' });
  if (!mongoose.isValidObjectId(studentId)) throw notFound();

  const student = await User.findOne({ _id: studentId, isActive: true }).select(PUBLIC_FIELDS);
  if (!student) throw notFound();

  const items = await Item.find({ owner: student._id, status: 'active', deletedAt: null })
    .sort({ createdAt: -1 })
    .limit(PROFILE_ITEM_LIMIT)
    .populate('owner', 'name');

  // Counted from loans that really finished: a loan only counts once both people confirmed the return.
  const [lent, borrowed, ratings] = await Promise.all([
    BorrowRequest.countDocuments({ lender: student._id, status: 'completed' }),
    BorrowRequest.countDocuments({ borrower: student._id, status: 'completed' }),
    getRatingSummaries([student._id]),
  ]);

  return { student, items, rating: ratings.get(String(student._id)), stats: { lent, borrowed } };
}
