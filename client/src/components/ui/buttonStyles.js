const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-bold transition duration-200 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50';

const VARIANTS = {
  primary: 'bg-forest text-cream hover:-translate-y-0.5 hover:bg-forest-deep',
  amber: 'bg-amber-accent text-forest-deep hover:-translate-y-0.5 hover:bg-[#f2a96a]',
  secondary: 'border border-forest/30 bg-white text-forest hover:border-forest hover:bg-forest hover:text-cream',
  light: 'bg-cream text-forest-deep hover:-translate-y-0.5 hover:bg-white',
  danger: 'border border-clay/50 bg-white text-clay hover:bg-clay hover:text-white',
  ghost: 'text-forest hover:bg-forest/5',
};

const SIZES = {
  sm: 'px-4 py-1.5 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-7 py-3 text-base',
};

/** One definition of "a button", for <button> and <Link> alike, so they never drift apart. */
export const btn = (variant = 'primary', size = 'md') => `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
