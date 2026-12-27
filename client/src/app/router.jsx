import { createBrowserRouter } from 'react-router-dom';

import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { LandingPage } from '../features/public/pages/LandingPage.jsx';
import { NotFoundPage } from '../features/public/pages/NotFoundPage.jsx';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
