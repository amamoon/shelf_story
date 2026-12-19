import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { gql, USER_FIELDS, type User } from '../api';
import { useAuth } from '../auth';

type Preview = { valid: boolean; groupName: string | null };

export function InvitePage() {
  const { token = '' } = useParams();
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    gql<{ invite: Preview }>(`query Invite($token: String!) { invite(token: $token) { valid groupName } }`, { token })
      .then(({ invite }) => setPreview(invite))
      .catch(() => setPreview({ valid: false, groupName: null }));
  }, [token]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { register } = await gql<{ register: { token: string; user: User } }>(
        `mutation Register($input: RegisterInput!) { register(input: $input) { token user { ${USER_FIELDS} } } }`,
        { input: { inviteToken: token, name, email, password } },
      );
      signIn(register.token, register.user);
      navigate('/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!preview) return <p className="page">Checking your invite…</p>;
  if (!preview.valid) {
    return (
      <main className="page">
        <h1>Invite not valid</h1>
        <p>This link has expired or was already used. Ask the admin for a new one.</p>
        <Link to="/login">Go to sign in</Link>
      </main>
    );
  }

  return (
    <main className="page">
      <h1>Join {preview.groupName ?? 'Shelf Story'}</h1>
      <form onSubmit={onSubmit} className="form">
        <label>
          Your name
          <input autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password (at least 8 characters)
          <input
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </main>
  );
}
