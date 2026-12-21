import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, gql, tokenStore } from './api';

function mockFetch(body: unknown, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({ ok, json: async () => body });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('tokenStore', () => {
  afterEach(() => tokenStore.clear());

  function openNewTab() {
    sessionStorage.clear();
  }

  it('keeps each tab signed in as its own user', () => {
    tokenStore.set('ada-token');
    const firstTab = sessionStorage.getItem('shelf-story.token');

    openNewTab();
    expect(tokenStore.get()).toBe('ada-token');
    tokenStore.clear();
    tokenStore.set('sam-token');

    sessionStorage.setItem('shelf-story.token', firstTab!);
    expect(tokenStore.get()).toBe('ada-token');

    openNewTab();
    expect(tokenStore.get()).toBe('sam-token');
  });
});

describe('gql', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    tokenStore.clear();
  });

  it('sends the saved token and returns data', async () => {
    tokenStore.set('abc');
    const fetchMock = mockFetch({ data: { me: { id: '1' } } });
    await expect(gql('query { me { id } }')).resolves.toEqual({ me: { id: '1' } });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc');
  });

  it('throws the server message and code', async () => {
    mockFetch({ errors: [{ message: 'Email or password is incorrect.', extensions: { code: 'UNAUTHENTICATED' } }] });
    const error = await gql('mutation { x }').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: 'Email or password is incorrect.', code: 'UNAUTHENTICATED' });
  });

  it('joins validation messages', async () => {
    mockFetch({
      errors: [
        {
          message: 'Bad Request Exception',
          extensions: { code: 'BAD_REQUEST', originalError: { message: ['email must be an email'] } },
        },
      ],
    });
    await expect(gql('mutation { x }')).rejects.toThrow('email must be an email');
  });
});
