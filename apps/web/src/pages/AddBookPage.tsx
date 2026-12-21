import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { gql } from '../api';
import { BookCover, CoverSize } from '../components/BookList';

interface Lookup {
  isbn: string;
  title: string;
  authors: string;
  coverUrl: string | null;
}

export function AddBookPage() {
  const navigate = useNavigate();
  const [isbn, setIsbn] = useState('');
  const [lookupState, setLookupState] = useState<'idle' | 'looking' | 'found' | 'missing'>('idle');
  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [lendable, setLendable] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function lookUp(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLookupState('looking');
    try {
      const { lookupIsbn } = await gql<{ lookupIsbn: Lookup | null }>(
        `query Lookup($isbn: String!) { lookupIsbn(isbn: $isbn) { isbn title authors coverUrl } }`,
        { isbn },
      );
      if (lookupIsbn) {
        setTitle(lookupIsbn.title);
        setAuthors(lookupIsbn.authors);
        setCoverUrl(lookupIsbn.coverUrl);
        setLookupState('found');
      } else {
        setCoverUrl(null);
        setLookupState('missing');
      }
    } catch (e) {
      setError((e as Error).message);
      setLookupState('idle');
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await gql(`mutation AddBook($input: AddBookInput!) { addBook(input: $input) { id } }`, {
        input: { isbn: isbn.trim() || null, title, authors, coverUrl, note: note || null, lendable },
      });
      navigate('/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1>Add a book</h1>
      <form onSubmit={lookUp} className="isbn-row">
        <label>
          ISBN (on the back cover, near the barcode)
          <input inputMode="numeric" value={isbn} onChange={(e) => setIsbn(e.target.value)} placeholder="978…" />
        </label>
        <button type="submit" disabled={!isbn.trim() || lookupState === 'looking'}>
          {lookupState === 'looking' ? 'Looking…' : 'Look up'}
        </button>
      </form>
      {lookupState === 'missing' && <p className="muted">No details found for that ISBN. Fill them in below.</p>}

      <form onSubmit={save} className="form">
        {coverUrl && <BookCover book={{ coverUrl, title }} size={CoverSize.Large} />}
        <label>
          Title
          <input required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Author(s)
          <input value={authors} onChange={(e) => setAuthors(e.target.value)} />
        </label>
        <label>
          Note (optional)
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Condition, edition, anything friends should know" />
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={lendable} onChange={(e) => setLendable(e.target.checked)} />
          Friends can ask to borrow this
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Add to my shelf'}
        </button>
      </form>
    </>
  );
}
