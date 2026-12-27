import { animate, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

export const EASE_OUT = [0.22, 1, 0.36, 1];

/** Fades and lifts its children in the first time they scroll into view. */
export function Reveal({ children, delay = 0, y = 18, className = '', as = 'div' }) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.6, delay, ease: EASE_OUT }}
    >
      {children}
    </Component>
  );
}

/** Counts up to `value` when it first appears. Shows the final number straight away for reduced motion. */
export function CountUp({ value, duration = 1.1, className = '', immediate = false }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true });
  // `immediate` is for numbers that sit beside an animation which starts straight away.
  const inView = immediate || seen;
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setShown(value);
      return undefined;
    }
    if (!inView) return undefined;
    const controls = animate(0, value, { duration, ease: EASE_OUT, onUpdate: (latest) => setShown(Math.round(latest)) });
    return () => controls.stop();
  }, [inView, reduced, value, duration]);

  return (
    <span ref={ref} className={`lining-nums tabular-nums ${className}`}>
      {shown}
    </span>
  );
}

/** A heading whose words rise out of a mask one after another. */
export function WordReveal({ text, className = '', delay = 0 }) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {text.split(' ').map((word, index) => (
        <span key={`${word}-${index}`} aria-hidden="true" className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: '115%' }}
            animate={{ y: 0 }}
            transition={{ duration: 0.75, delay: delay + index * 0.07, ease: EASE_OUT }}
          >
            {word}&nbsp;
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Moves a soft highlight (see .spotlight in index.css) to wherever the pointer is on the card. */
export function trackPointer(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
}
