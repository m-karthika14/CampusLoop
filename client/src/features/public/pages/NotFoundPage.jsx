import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { EASE_OUT } from '../../../components/motion/primitives.jsx';
import { btn } from '../../../components/ui/buttonStyles.js';
import { LoopMark } from '../../../components/ui/LoopMark.jsx';

export function NotFoundPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
      className="py-10 text-center"
    >
      <div className="mx-auto flex items-center justify-center gap-3 font-display text-8xl font-semibold text-forest sm:text-9xl" aria-hidden="true">
        4
        <LoopMark size={96} className="text-forest" />
        4
      </div>
      <h1 className="mt-6 text-4xl font-semibold text-forest">Page not found</h1>
      <p className="mx-auto mt-3 max-w-md text-lg text-ink-soft">That page has wandered off. It happens to the best borrowed things.</p>
      <Link to="/" className={`${btn('primary', 'lg')} mt-8`}>
        Back to the home page
      </Link>
    </motion.div>
  );
}
