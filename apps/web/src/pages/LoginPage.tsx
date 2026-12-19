import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { gql, USER_FIELDS, type User } from '../api';
import { useAuth } from '../auth';

export function LoginPage() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { login } = await gql<{ login: { token: string; user: User } }>(
        `mutation Login($input: LoginInput!) { login(input: $input) { token user { ${USER_FIELDS} } } }`,
        { input: { email, password } },
      );
      signIn(login.token, login.user);
      navigate('/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page">
      <h1>Shelf Story</h1>
      <form onSubmit={onSubmit} className="form">
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="muted">New here? Ask the group admin for an invite link.</p>
    </main>
  );
}
