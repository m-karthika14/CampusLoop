import { createBrowserRouter } from 'react-router-dom';

import { AppLayout } from '../components/layout/AppLayout.jsx';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { GuestRoute, ProtectedRoute } from '../features/auth/components/RouteGuards.jsx';
import { LoginPage } from '../features/auth/pages/LoginPage.jsx';
import { RegisterPage } from '../features/auth/pages/RegisterPage.jsx';
import { HomePage } from '../features/home/pages/HomePage.jsx';
import { LandingPage } from '../features/public/pages/LandingPage.jsx';
import { NotFoundPage } from '../features/public/pages/NotFoundPage.jsx';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      {
        element: <GuestRoute />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [{ element: <AppLayout />, children: [{ path: '/home', element: <HomePage /> }] }],
  },
]);
