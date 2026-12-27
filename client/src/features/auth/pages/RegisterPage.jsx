import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { FormField } from '../../../components/shared/FormField.jsx';
import { useRegister } from '../auth.hooks.js';
import { AuthForm, fieldErrors } from '../components/AuthForm.jsx';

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
    <>
      <AuthForm
        title="Create your account"
        submitLabel="Create account"
        pending={register.isPending}
        error={register.error?.message}
        onSubmit={submit}
      >
        <FormField label="Full name" name="name" autoComplete="name" required error={errors.name} />
        <FormField label="College email" name="email" type="email" autoComplete="email" required error={errors.email} />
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
        <FormField label="College" name="college" required error={errors.college} />
        <FormField label="Department (optional)" name="department" error={errors.department} />
        <FormField
          label="Study year (optional)"
          name="studyYear"
          type="number"
          min={1}
          max={6}
          error={errors.studyYear}
        />
      </AuthForm>
      <p className="mx-auto mt-4 max-w-md">
        Already registered?{' '}
        <Link to="/login" state={location.state} className="underline">
          Log in
        </Link>
      </p>
    </>
  );
}
