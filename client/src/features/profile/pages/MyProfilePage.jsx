import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { fieldClass, FieldError, FormField } from '../../../components/shared/FormField.jsx';
import { useCurrentUser } from '../../auth/auth.hooks.js';
import { fieldErrors } from '../../auth/components/AuthForm.jsx';
import { StudentCardPreview } from '../../students/components/StudentCard.jsx';
import { useUpdateProfile } from '../profile.hooks.js';

const BIO_LIMIT = 500;
const YEAR_OPTIONS = [1, 2, 3, 4, 5, 6];

function toFormValues(user) {
  return {
    name: user.name,
    college: user.college,
    department: user.department ?? '',
    studyYear: user.studyYear ? String(user.studyYear) : '',
    bio: user.bio ?? '',
    avatarUrl: user.avatarUrl ?? '',
  };
}

/** A ring that fills as the bio grows, turning clay as it nears the limit. */
function BioMeter({ length }) {
  const radius = 11;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(length / BIO_LIMIT, 1);
  const nearLimit = ratio > 0.9;

  return (
    <span className="flex items-center gap-2 text-sm tabular-nums text-ink-soft" aria-live="polite">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="-rotate-90">
        <circle cx="14" cy="14" r={radius} fill="none" stroke="#e8f0e8" strokeWidth="3" />
        <motion.circle
          cx="14"
          cy="14"
          r={radius}
          fill="none"
          stroke={nearLimit ? '#b5502f' : '#163b32'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          animate={{ strokeDashoffset: circumference * (1 - ratio) }}
          transition={{ duration: 0.25 }}
        />
      </svg>
      {length} / {BIO_LIMIT}
    </span>
  );
}

export function MyProfilePage() {
  const { data: user } = useCurrentUser();
  const update = useUpdateProfile();
  const [values, setValues] = useState(() => toFormValues(user));
  const [saved, setSaved] = useState(false);
  const errors = fieldErrors(update.error);

  const initial = toFormValues(user);
  const dirty = Object.keys(initial).some((key) => initial[key] !== values[key]);

  useEffect(() => {
    if (!saved) return undefined;
    const timeout = setTimeout(() => setSaved(false), 3200);
    return () => clearTimeout(timeout);
  }, [saved]);

  const set = (key) => (event) => {
    setSaved(false);
    setValues((current) => ({ ...current, [key]: event.target.value }));
  };

  function submit(event) {
    event.preventDefault();
    update.mutate(
      {
        name: values.name,
        college: values.college,
        department: values.department,
        studyYear: values.studyYear ? Number(values.studyYear) : null,
        bio: values.bio,
        avatarUrl: values.avatarUrl,
      },
      {
        onSuccess: (saved_) => {
          setValues(toFormValues(saved_));
          setSaved(true);
        },
      },
    );
  }

  const preview = {
    id: user.id,
    name: values.name.trim() || 'Your name',
    college: values.college.trim() || 'Your college',
    department: values.department.trim() || null,
    studyYear: values.studyYear ? Number(values.studyYear) : null,
    bio: values.bio.trim() || null,
    avatarUrl: values.avatarUrl.trim().startsWith('https://') ? values.avatarUrl.trim() : null,
  };

  return (
    <>
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-clay">Your profile</p>
      <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-[1.05] text-forest sm:text-5xl">
        How the campus <em className="font-medium text-clay">sees you.</em>
      </h1>
      <p className="mt-4 max-w-xl text-lg text-ink-soft">
        Other students see this when they browse the directory or look at your listings. Your email never appears.
      </p>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <motion.form
          onSubmit={submit}
          noValidate
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
          className="space-y-5 rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-8"
        >
          {update.isError && !update.error.errors?.length && (
            <p role="alert" className="rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 font-medium text-clay">
              {update.error.message}
            </p>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Full name" name="name" value={values.name} onChange={set('name')} error={errors.name} autoComplete="name" />
            <FormField label="College" name="college" value={values.college} onChange={set('college')} error={errors.college} />
            <FormField
              label="Department"
              name="department"
              value={values.department}
              onChange={set('department')}
              error={errors.department}
              placeholder="e.g. Mechanical Engineering"
            />
            <div>
              <label htmlFor="studyYear" className="block text-sm font-semibold text-forest">
                Study year
              </label>
              <select
                id="studyYear"
                name="studyYear"
                value={values.studyYear}
                onChange={set('studyYear')}
                aria-invalid={Boolean(errors.studyYear)}
                className={fieldClass}
              >
                <option value="">Prefer not to say</option>
                {YEAR_OPTIONS.map((year) => (
                  <option key={year} value={year}>
                    Year {year}
                  </option>
                ))}
              </select>
              <FieldError>{errors.studyYear}</FieldError>
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between gap-3">
              <label htmlFor="bio" className="block text-sm font-semibold text-forest">
                Bio
              </label>
              <BioMeter length={values.bio.length} />
            </div>
            <textarea
              id="bio"
              name="bio"
              rows={4}
              value={values.bio}
              onChange={set('bio')}
              aria-invalid={Boolean(errors.bio)}
              placeholder="What do you usually lend? When are you around campus?"
              className={fieldClass}
            />
            <FieldError>{errors.bio}</FieldError>
          </div>

          <FormField
            label="Profile photo link"
            name="avatarUrl"
            type="url"
            value={values.avatarUrl}
            onChange={set('avatarUrl')}
            error={errors.avatarUrl}
            placeholder="https://…"
            hint="Optional. Without one, your initials are shown."
          />

          <div className="flex flex-wrap items-center gap-4 border-t border-forest/10 pt-5">
            <button
              type="submit"
              disabled={!dirty || update.isPending}
              className="rounded-full bg-forest px-6 py-3 font-bold text-cream transition hover:-translate-y-0.5 hover:bg-forest-deep disabled:translate-y-0 disabled:opacity-45"
            >
              {update.isPending ? 'Saving…' : 'Save changes'}
            </button>
            {dirty && !update.isPending && (
              <button
                type="button"
                onClick={() => {
                  setValues(initial);
                  update.reset();
                }}
                className="font-semibold text-ink-soft underline underline-offset-4 hover:text-forest"
              >
                Discard
              </button>
            )}
            <AnimatePresence>
              {saved && (
                <motion.p
                  role="status"
                  initial={{ opacity: 0, x: -8, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 rounded-full bg-sage px-4 py-2 text-sm font-bold text-forest"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <motion.path d="M3 8.5l3.2 3.2L13 4.8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4 }} />
                  </svg>
                  Profile updated
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </motion.form>

        <aside aria-label="Profile preview" className="lg:sticky lg:top-24">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">Live preview</p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }}>
            <StudentCardPreview student={preview} />
          </motion.div>
          <div className="mt-5 space-y-2 text-sm">
            <p className="text-ink-soft">
              Signed in as <span className="font-semibold text-ink">{user.email}</span>. Only you can see this.
            </p>
            <p>
              <Link to={`/students/${user.id}`} className="font-bold text-forest underline underline-offset-4">
                See your public profile
              </Link>
            </p>
            <p>
              <Link to="/my-items" className="font-bold text-forest underline underline-offset-4">
                Manage your items
              </Link>
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
