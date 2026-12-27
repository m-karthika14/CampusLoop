import { useQuery } from '@tanstack/react-query';

import { getDashboardSummary } from './dashboard.api.js';

export const useDashboard = () =>
  useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: getDashboardSummary,
    refetchOnWindowFocus: 'always',
  });
