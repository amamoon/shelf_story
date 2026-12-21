import { beforeAll, describe, expect, it } from 'vitest';
import { Client, invite, isoDaysFromNow } from './client.js';
import { ADMIN, OTHER_ADMIN } from './env.js';

const BOOK = `id title onLoanUntil myLoan { id status }`;
const LOANS = `myLoans { id status dueDate overdue iAmOwner book { id title } borrower { name } owner { name } }`;

describe('borrowing a book, end to end', () => {
  let ada: Client;
  let sam: Client;
  let bea: Client;
  let otto: Client;
  let bookId: string;

  beforeAll(async () => {
    ada = await Client.login(ADMIN.email, ADMIN.password);
    otto = await Client.login(OTHER_ADMIN.email, OTHER_ADMIN.password);
    sam = await invite(ada, 'sam', 'sam@e2e.test');
    bea = await invite(ada, 'bea', 'bea@e2e.test');

    const { addBook } = await ada.gql(
      `mutation($input: AddBookInput!) { addBook(input: $input) { id } }`,
      { input: { title: 'Dune', authors: 'Frank Herbert', isbn: '9780441172719', note: 'Paperback' } },
    );
    bookId = addBook.id;
  });

  it("lets members see each other's shelves but not other groups'", async () => {
    const { members } = await sam.gql(`{ members { id name } }`);
    expect(members.map((m: { name: string }) => m.name).sort()).toEqual(['Ada', 'bea', 'sam']);

    const adaId = members.find((m: { name: string }) => m.name === 'Ada').id;
    const { shelf } = await sam.gql(`query($id: ID!) { shelf(ownerId: $id) { title } }`, { id: adaId });
    expect(shelf).toEqual([{ title: 'Dune' }]);

    expect(await otto.errorCode(`query($id: ID!) { book(id: $id) { id } }`, { id: bookId })).toBe('NOT_FOUND');
    expect(
      await otto.errorCode(`mutation($input: RequestLoanInput!) { requestLoan(input: $input) { id } }`, {
        input: { bookId, dueDate: isoDaysFromNow(10) },
      }),
    ).toBe('NOT_FOUND');
  });

  it('runs request, approve, hand over and return between two people', async () => {
    const request = `mutation($input: RequestLoanInput!) { requestLoan(input: $input) { id status dueDate borrowerId } }`;
    const dueDate = isoDaysFromNow(21);

    const { requestLoan: samLoan } = await sam.gql(request, { input: { bookId, dueDate, message: 'Please!' } });
    expect(samLoan).toMatchObject({ status: 'requested', dueDate });
    const { requestLoan: beaLoan } = await bea.gql(request, { input: { bookId, dueDate: isoDaysFromNow(30) } });

    const { book: samView } = await sam.gql(`query($id: ID!) { book(id: $id) { ${BOOK} } }`, { id: bookId });
    expect(samView.myLoan).toEqual({ id: samLoan.id, status: 'requested' });

    const { myLoans: adaLoans } = await ada.gql(`{ ${LOANS} }`);
    expect(adaLoans.filter((l: { status: string }) => l.status === 'requested')).toHaveLength(2);
    expect(adaLoans.every((l: { iAmOwner: boolean }) => l.iAmOwner)).toBe(true);

    expect(await sam.errorCode(`mutation($id: ID!) { approveLoan(id: $id) { id } }`, { id: samLoan.id })).toBe('FORBIDDEN');

    await ada.gql(`mutation($id: ID!) { approveLoan(id: $id) { status } }`, { id: samLoan.id });
    expect(await ada.errorCode(`mutation($id: ID!) { approveLoan(id: $id) { id } }`, { id: beaLoan.id })).toBe('CONFLICT');

    const { book: beaView } = await bea.gql(`query($id: ID!) { book(id: $id) { ${BOOK} } }`, { id: bookId });
    expect(beaView.onLoanUntil).toBe(dueDate);
    const shelfQuery = `query($id: ID!) { shelf(ownerId: $id) { id onLoanUntil borrowed owner { name } borrower { name } } }`;
    const { shelf: samShelf } = await bea.gql(shelfQuery, { id: samLoan.borrowerId });
    expect(samShelf).toEqual([{ id: bookId, onLoanUntil: dueDate, borrowed: true, owner: { name: 'Ada' }, borrower: { name: 'sam' } }]);
    const { myShelf: adaShelf } = await ada.gql(`{ myShelf { id borrowed borrower { name } } }`);
    expect(adaShelf.find((b: { id: string }) => b.id === bookId)).toEqual({ id: bookId, borrowed: false, borrower: { name: 'sam' } });
    expect(await ada.errorCode(`mutation($id: ID!) { removeBook(id: $id) }`, { id: bookId })).toBe('CONFLICT');

    await ada.gql(`mutation($id: ID!) { markHandedOver(id: $id) { status } }`, { id: samLoan.id });
    const { myLoans: samLoans } = await sam.gql(`{ ${LOANS} }`);
    expect(samLoans[0]).toMatchObject({ status: 'handed_over', overdue: false, owner: { name: 'Ada' }, book: { title: 'Dune' } });

    expect(await sam.errorCode(`mutation($id: ID!) { markReturned(id: $id) { id } }`, { id: samLoan.id })).toBe('FORBIDDEN');
    await ada.gql(`mutation($id: ID!) { markReturned(id: $id) { status } }`, { id: samLoan.id });

    const { book: after } = await bea.gql(`query($id: ID!) { book(id: $id) { ${BOOK} } }`, { id: bookId });
    expect(after.onLoanUntil).toBeNull();
    const { myShelf: samShelfAfter } = await sam.gql(`{ myShelf { id } }`);
    expect(samShelfAfter).toEqual([]);

    const { approveLoan } = await ada.gql(`mutation($id: ID!) { approveLoan(id: $id) { status } }`, { id: beaLoan.id });
    expect(approveLoan.status).toBe('approved');
  });

  it('lets a borrower cancel and an owner decline', async () => {
    const { addBook } = await ada.gql(`mutation($input: AddBookInput!) { addBook(input: $input) { id } }`, {
      input: { title: 'Emma', authors: 'Jane Austen' },
    });
    const request = `mutation($input: RequestLoanInput!) { requestLoan(input: $input) { id } }`;
    const { requestLoan: a } = await sam.gql(request, { input: { bookId: addBook.id, dueDate: isoDaysFromNow(7) } });
    const { requestLoan: b } = await bea.gql(request, { input: { bookId: addBook.id, dueDate: isoDaysFromNow(7) } });

    const { cancelLoan } = await sam.gql(`mutation($id: ID!) { cancelLoan(id: $id) { status } }`, { id: a.id });
    expect(cancelLoan.status).toBe('cancelled');
    const { declineLoan } = await ada.gql(`mutation($id: ID!) { declineLoan(id: $id) { status } }`, { id: b.id });
    expect(declineLoan.status).toBe('declined');
  });

  it('refuses books that are not lendable and past return dates', async () => {
    const { addBook } = await ada.gql(`mutation($input: AddBookInput!) { addBook(input: $input) { id } }`, {
      input: { title: 'Diary', authors: '', lendable: false },
    });
    const request = `mutation($input: RequestLoanInput!) { requestLoan(input: $input) { id } }`;
    expect(await sam.errorCode(request, { input: { bookId: addBook.id, dueDate: isoDaysFromNow(7) } })).toBe('BAD_REQUEST');
    expect(await sam.errorCode(request, { input: { bookId, dueDate: isoDaysFromNow(-1) } })).toBe('BAD_REQUEST');
  });
});
