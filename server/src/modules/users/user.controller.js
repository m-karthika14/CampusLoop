import { toCurrentUser } from '../auth/auth.dto.js';
import { toItemSummary } from '../items/item.dto.js';
import { toPublicStudent } from './user.dto.js';
import { getStudentProfile, listStudents, updateProfile } from './user.service.js';

export const userController = {
  me(req, res) {
    res.json({ success: true, data: { user: toCurrentUser(req.user) } });
  },

  async updateMe(req, res) {
    const user = await updateProfile(req.user, req.body);
    res.json({ success: true, data: { user: toCurrentUser(user) } });
  },

  async directory(req, res) {
    const { students, ratings, departments, meta } = await listStudents(req.validatedQuery);
    res.json({
      success: true,
      data: { students: students.map((student) => toPublicStudent(student, ratings.get(String(student._id)))), departments, ...meta },
    });
  },

  async studentProfile(req, res) {
    const { student, items, rating, stats } = await getStudentProfile(req.params.studentId);
    res.json({ success: true, data: { student: toPublicStudent(student, rating), items: items.map(toItemSummary), stats } });
  },
};
