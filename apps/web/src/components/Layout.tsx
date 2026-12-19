import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth';

export function Layout() {
  const { signOut } = useAuth();
  return (
    <>
      <header className="nav">
        <span className="brand">Shelf Story</span>
        <nav>
          <NavLink to="/" end>
            My shelf
          </NavLink>
          <NavLink to="/friends">Friends</NavLink>
          <button type="button" className="link" onClick={signOut}>
            Sign out
          </button>
        </nav>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
