import { createBrowserRouter } from 'react-router-dom';

import { AppLayout } from '../components/layout/AppLayout.jsx';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { GuestRoute, ProtectedRoute } from '../features/auth/components/RouteGuards.jsx';
import { LoginPage } from '../features/auth/pages/LoginPage.jsx';
import { RegisterPage } from '../features/auth/pages/RegisterPage.jsx';
import { HomePage } from '../features/home/pages/HomePage.jsx';
import { CreateItemPage } from '../features/items/pages/CreateItemPage.jsx';
import { EditItemPage } from '../features/items/pages/EditItemPage.jsx';
import { ExploreItemsPage } from '../features/items/pages/ExploreItemsPage.jsx';
import { ItemDetailsPage } from '../features/items/pages/ItemDetailsPage.jsx';
import { MyItemsPage } from '../features/items/pages/MyItemsPage.jsx';
import { SmartMatchPage } from '../features/matching/pages/SmartMatchPage.jsx';
import { MyProfilePage } from '../features/profile/pages/MyProfilePage.jsx';
import { LandingPage } from '../features/public/pages/LandingPage.jsx';
import { NotFoundPage } from '../features/public/pages/NotFoundPage.jsx';
import { ReceivedRequestsPage } from '../features/requests/pages/ReceivedRequestsPage.jsx';
import { SentRequestsPage } from '../features/requests/pages/SentRequestsPage.jsx';
import { StudentProfilePage } from '../features/students/pages/StudentProfilePage.jsx';
import { StudentsPage } from '../features/students/pages/StudentsPage.jsx';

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
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/home', element: <HomePage /> },
          { path: '/explore', element: <ExploreItemsPage /> },
          { path: '/match', element: <SmartMatchPage />, handle: { wide: true } },
          { path: '/students', element: <StudentsPage />, handle: { wide: true } },
          { path: '/students/:studentId', element: <StudentProfilePage />, handle: { wide: true } },
          { path: '/profile', element: <MyProfilePage />, handle: { wide: true } },
          { path: '/items/new', element: <CreateItemPage /> },
          { path: '/items/:itemId', element: <ItemDetailsPage /> },
          { path: '/items/:itemId/edit', element: <EditItemPage /> },
          { path: '/my-items', element: <MyItemsPage /> },
          { path: '/requests/received', element: <ReceivedRequestsPage /> },
          { path: '/requests/sent', element: <SentRequestsPage /> },
        ],
      },
    ],
  },
]);
