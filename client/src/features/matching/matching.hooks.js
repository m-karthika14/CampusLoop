import { useMutation } from '@tanstack/react-query';

import { searchMatches } from './matching.api.js';

export const useMatchSearch = () => useMutation({ mutationFn: searchMatches });
