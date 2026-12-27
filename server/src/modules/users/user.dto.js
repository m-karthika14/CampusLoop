/**
 * What any signed-in student may see about another student. An allowlist, not an omit
 * list: a field added to the model later stays private until it is named here.
 */
export function toPublicStudent(user, rating = { average: null, count: 0 }) {
  return {
    id: String(user._id),
    name: user.name,
    college: user.college,
    department: user.department ?? null,
    studyYear: user.studyYear ?? null,
    bio: user.bio ?? null,
    avatarUrl: user.avatarUrl ?? null,
    memberSince: user.createdAt,
    // Worked out from real reviews each time; there is no stored average to trust or tamper with.
    rating,
  };
}
