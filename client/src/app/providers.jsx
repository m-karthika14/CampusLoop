import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';

import { queryClient } from './queryClient.js';

export function Providers({ children }) {
  return (
    // "user": transforms and layout animation stop for anyone who asked for reduced motion.
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </MotionConfig>
  );
}
