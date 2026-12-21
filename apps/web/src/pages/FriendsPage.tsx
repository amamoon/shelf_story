import { Link } from 'react-router';
import { UserRole } from '../api';
import { useAuth } from '../auth';
import { InvitePanel } from '../components/InvitePanel';
import type { Member } from '../books';
import { useQuery } from '../useQuery';

export function FriendsPage() {
  const { user } = useAuth();
  const { data, error } = useQuery<{ members: Member[] }>(`query Members { members { id name } }`);
  const friends = data?.members.filter((m) => m.id !== user?.id) ?? [];

  return (
    <>
      <h1>Friends</h1>
      {error && <p className="error">{error}</p>}
      {data &&
        (friends.length === 0 ? (
          <p className="muted">No one else has joined yet.</p>
        ) : (
          <ul className="member-list">
            {friends.map((m) => (
              <li key={m.id}>
                <Link to={`/friends/${m.id}`}>{m.name}</Link>
              </li>
            ))}
          </ul>
        ))}
      {user?.role === UserRole.Admin && <InvitePanel />}
    </>
  );
}
