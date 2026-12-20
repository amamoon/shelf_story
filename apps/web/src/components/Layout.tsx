import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { gql } from '../api';
import { useAuth } from '../auth';

/** Requests waiting for my answer plus my overdue loans; shown as a badge on "Loans". */
function useLoansBadge() {
  const location = useLocation();
  const [count, setCount] = useState(0);
  useEffect(() => {
    gql<{ myLoans: { status: string; iAmOwner: boolean; overdue: boolean }[] }>(
      `query LoansBadge { myLoans { status iAmOwner overdue } }`,
    )
      .then(({ myLoans }) => setCount(myLoans.filter((l) => (l.iAmOwner && l.status === 'requested') || l.overdue).length))
      .catch(() => setCount(0));
  }, [location.key]);
  return count;
}

export function Layout() {
  const { signOut } = useAuth();
  const badge = useLoansBadge();
  return (
    <>
      <header className="nav">
        <span className="brand">Shelf Story</span>
        <nav>
          <NavLink to="/" end>
            My shelf
          </NavLink>
          <NavLink to="/loans">
            Loans{badge > 0 && <span className="badge" aria-label={`${badge} need attention`}>{badge}</span>}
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
