import { useState } from 'react';
import { Link } from 'react-router';
import { gql } from '../api';
import { BookCover } from '../components/BookList';
import { formatDate } from '../dates';
import { LOAN_FIELDS, LoanStatus, STATUS_LABEL, type Loan } from '../loans';
import { useQuery } from '../useQuery';

const FINISHED = new Set([LoanStatus.Declined, LoanStatus.Cancelled, LoanStatus.Returned]);

export function LoansPage() {
  const { data, error, reload } = useQuery<{ myLoans: Loan[] }>(`query MyLoans { myLoans { ${LOAN_FIELDS} } }`);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;

  const loans = data.myLoans;
  const requests = loans.filter((l) => l.iAmOwner && l.status === LoanStatus.Requested);
  const lent = loans.filter((l) => l.iAmOwner && (l.status === LoanStatus.Approved || l.status === LoanStatus.HandedOver));
  const borrowing = loans.filter((l) => !l.iAmOwner && !FINISHED.has(l.status));
  const history = loans.filter((l) => FINISHED.has(l.status));

  return (
    <>
      <h1>Loans</h1>
      <Section title="Requests for your books" loans={requests} empty="No requests right now." onChange={reload} />
      <Section title="Lent out" loans={lent} empty="Nothing lent out." onChange={reload} />
      <Section title="Borrowing" loans={borrowing} empty="You're not borrowing anything." onChange={reload} />
      {history.length > 0 && (
        <details className="history">
          <summary>History ({history.length})</summary>
          <Section title="" loans={history} empty="" onChange={reload} />
        </details>
      )}
    </>
  );
}

function Section({ title, loans, empty, onChange }: { title: string; loans: Loan[]; empty: string; onChange: () => void }) {
  return (
    <section className="loan-section">
      {title && <h2>{title}</h2>}
      {loans.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="loan-list">
          {loans.map((loan) => (
            <LoanRow key={loan.id} loan={loan} onChange={onChange} />
          ))}
        </ul>
      )}
    </section>
  );
}

const ACTIONS: Record<string, { label: string; mutation: string; style?: string }[]> = {
  'owner:requested': [
    { label: 'Approve', mutation: 'approveLoan' },
    { label: 'Decline', mutation: 'declineLoan', style: 'link' },
  ],
  'owner:approved': [{ label: 'Mark handed over', mutation: 'markHandedOver' }],
  'owner:handed_over': [{ label: 'Mark returned', mutation: 'markReturned' }],
  'borrower:requested': [{ label: 'Cancel request', mutation: 'cancelLoan', style: 'link' }],
};

function LoanRow({ loan, onChange }: { loan: Loan; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const other = loan.iAmOwner ? loan.borrower : loan.owner;
  const actions = ACTIONS[`${loan.iAmOwner ? 'owner' : 'borrower'}:${loan.status}`] ?? [];

  async function act(mutation: string) {
    setBusy(true);
    setError(null);
    try {
      await gql(`mutation Act($id: ID!) { ${mutation}(id: $id) { id } }`, { id: loan.id });
      onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="loan-row">
      {loan.book ? <BookCover book={loan.book} /> : <div className="cover cover-small cover-blank">?</div>}
      <div className="loan-body">
        <strong>{loan.book ? <Link to={`/books/${loan.book.id}`}>{loan.book.title}</Link> : 'Removed book'}</strong>
        <span className="muted">
          {loan.iAmOwner ? `${other.name} · ` : `From ${other.name} · `}
          {STATUS_LABEL[loan.status]} · return by {formatDate(loan.dueDate)}
        </span>
        {loan.overdue && <span className="tag tag-overdue">Overdue</span>}
        {loan.message && loan.status === LoanStatus.Requested && <span className="loan-message">“{loan.message}”</span>}
        {actions.length > 0 && (
          <div className="loan-actions">
            {actions.map((a) => (
              <button key={a.mutation} type="button" className={a.style} disabled={busy} onClick={() => act(a.mutation)}>
                {a.label}
              </button>
            ))}
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </li>
  );
}
