import { useState } from 'react';
import { gql } from '../api';
import { useAuth } from '../auth';

export function HomePage() {
  const { user, signOut } = useAuth();
  return (
    <main className="page">
      <header className="topbar">
        <h1>Shelf Story</h1>
        <button type="button" className="link" onClick={signOut}>
          Sign out
        </button>
      </header>
      <p>Hi {user?.name}. Shelves and borrowing are coming next.</p>
      {user?.role === 'admin' && <InvitePanel />}
    </main>
  );
}

function InvitePanel() {
  const [invite, setInvite] = useState<{ url: string; expiresAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function create() {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const { createInvite } = await gql<{ createInvite: { url: string; expiresAt: string } }>(
        `mutation CreateInvite { createInvite { url expiresAt } }`,
      );
      setInvite(createInvite);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!invite) return;
    await navigator.clipboard.writeText(invite.url);
    setCopied(true);
  }

  return (
    <section className="card">
      <h2>Invite someone</h2>
      <p className="muted">Each link works for one person and expires after 14 days.</p>
      <button type="button" onClick={create} disabled={busy}>
        {busy ? 'Creating…' : 'Create invite link'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
      {invite && (
        <div className="invite">
          <input readOnly value={invite.url} aria-label="Invite link" onFocus={(e) => e.target.select()} />
          <button type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
          <p className="muted">Expires {new Date(invite.expiresAt).toLocaleDateString()}</p>
        </div>
      )}
    </section>
  );
}
