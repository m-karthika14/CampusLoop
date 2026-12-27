import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';

import { FormField } from '../../../components/shared/FormField.jsx';
import { queryKeys } from '../../../lib/queryKeys.js';
import { useLogin } from '../auth.hooks.js';
import { AuthForm } from '../components/AuthForm.jsx';
import { AuthShell } from '../components/AuthShell.jsx';

export function LoginPage() {
  const login = useLogin();
  const location = useLocation();
  const { data: notice } = useQuery({ queryKey: queryKeys.authNotice, queryFn: () => null, enabled: false });

  return (
    <AuthShell
      heading="Good to see you again."
      text="Your requests, your items and your campus are right where you left them."
      points={['See who wants to borrow from you', 'Find what you need with Smart Match', 'Keep track of every loan']}
    >
      {notice && (
        <p role="status" className="mb-5 rounded-2xl border border-amber-accent/50 bg-amber-accent/15 px-4 py-3 font-medium text-forest-deep">
          {notice}
        </p>
      )}
      <AuthForm
        title="Log in"
        subtitle="Welcome back to CampusLoop."
        submitLabel="Log in"
        pending={login.isPending}
        error={login.error?.message}
        onSubmit={(values) => login.mutate(values)}
      >
        <FormField label="College email" name="email" type="email" autoComplete="email" required />
        <FormField label="Password" name="password" type="password" autoComplete="current-password" required />
      </AuthForm>
      <p className="mt-6 text-ink-soft">
        New here?{' '}
        <Link to="/register" state={location.state} className="font-bold text-forest underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
