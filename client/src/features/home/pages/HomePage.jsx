import { useCurrentUser } from '../../auth/auth.hooks.js';

export function HomePage() {
  const { data: user } = useCurrentUser();

  return (
    <>
      <h1 className="text-2xl font-bold text-forest">Welcome, {user.name}</h1>
      <p className="mt-2">
        {[user.college, user.department, user.studyYear && `Year ${user.studyYear}`].filter(Boolean).join(' · ')}
      </p>
    </>
  );
}
