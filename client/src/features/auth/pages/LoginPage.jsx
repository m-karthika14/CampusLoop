import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';

import { FormField } from '../../../components/shared/FormField.jsx';
import { queryKeys } from '../../../lib/queryKeys.js';
import { useLogin } from '../auth.hooks.js';
import { AuthForm } from '../components/AuthForm.jsx';

export function LoginPage() {
  const login = useLogin();
  const location = useLocation();
  const { data: notice } = useQuery({ queryKey: queryKeys.authNotice, queryFn: () => null, enabled: false });

  return (
    <>
      {notice && (
        <p role="status" className="mx-auto mb-4 max-w-md">
          {notice}
        </p>
      )}
      <AuthForm
        title="Log in"
        submitLabel="Log in"
        pending={login.isPending}
        error={login.error?.message}
        onSubmit={(values) => login.mutate(values)}
      >
        <FormField label="College email" name="email" type="email" autoComplete="email" required />
        <FormField label="Password" name="password" type="password" autoComplete="current-password" required />
      </AuthForm>
      <p className="mx-auto mt-4 max-w-md">
        New here?{' '}
        <Link to="/register" state={location.state} className="underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
