import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { FormField } from '../../../components/shared/FormField.jsx';
import { useRegister } from '../auth.hooks.js';
import { AuthForm, fieldErrors } from '../components/AuthForm.jsx';
import { AuthShell } from '../components/AuthShell.jsx';

export function RegisterPage() {
  const register = useRegister();
  const location = useLocation();
  const [mismatch, setMismatch] = useState(false);
  const errors = fieldErrors(register.error);

  function submit({ confirmPassword, department, studyYear, ...values }) {
    const passwordsDiffer = values.password !== confirmPassword;
    setMismatch(passwordsDiffer);
    if (passwordsDiffer) return;

    register.mutate({
      ...values,
      ...(department.trim() && { department }),
      ...(studyYear && { studyYear: Number(studyYear) }),
    });
  }

  return (
    <AuthShell
      heading="Join the loop."
      text="Borrow what you need, lend what you don’t, and keep good things moving around campus."
      points={['Free for every student', 'You decide who borrows what', 'Takes about a minute']}
    >
      <AuthForm
        title="Create your account"
        subtitle="Use your college email so classmates know it is you."
        submitLabel="Create account"
        pending={register.isPending}
        error={register.error?.message}
        onSubmit={submit}
      >
        <FormField label="Full name" name="name" autoComplete="name" required error={errors.name} />
        <FormField label="College email" name="email" type="email" autoComplete="email" required error={errors.email} />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            error={errors.password}
          />
          <FormField
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            error={mismatch ? 'Passwords do not match' : undefined}
          />
        </div>
        <FormField label="College" name="college" required error={errors.college} />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Department (optional)" name="department" error={errors.department} />
          <FormField label="Study year (optional)" name="studyYear" type="number" min={1} max={6} error={errors.studyYear} />
        </div>
      </AuthForm>
      <p className="mt-6 text-ink-soft">
        Already registered?{' '}
        <Link to="/login" state={location.state} className="font-bold text-forest underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
