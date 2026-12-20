import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './auth';
import { Layout } from './components/Layout';
import { AddBookPage } from './pages/AddBookPage';
import { BookPage } from './pages/BookPage';
import { FriendsPage } from './pages/FriendsPage';
import { InvitePage } from './pages/InvitePage';
import { LoansPage } from './pages/LoansPage';
import { LoginPage } from './pages/LoginPage';
import { MemberShelfPage } from './pages/MemberShelfPage';
import { MyShelfPage } from './pages/MyShelfPage';

function RequireUser({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="page">Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/invite/:token" element={<InvitePage />} />
      <Route
        element={
          <RequireUser>
            <Layout />
          </RequireUser>
        }
      >
        <Route index element={<MyShelfPage />} />
        <Route path="books/new" element={<AddBookPage />} />
        <Route path="books/:id" element={<BookPage />} />
        <Route path="loans" element={<LoansPage />} />
        <Route path="friends" element={<FriendsPage />} />
        <Route path="friends/:id" element={<MemberShelfPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
