/** The signed-in user's own view of their account. Never used for other students. */
export function toCurrentUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    college: user.college,
    department: user.department ?? null,
    studyYear: user.studyYear ?? null,
    bio: user.bio ?? null,
    avatarUrl: user.avatarUrl ?? null,
    memberSince: user.createdAt,
  };
}
