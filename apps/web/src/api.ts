/**
 * A tiny GraphQL client: POST the query, return `data`, or throw the first error.
 * No caching or magic; each page asks for what it needs.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string | undefined,
  ) {
    super(message);
  }
}

const TOKEN_KEY = 'shelf-story.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const API_URL = import.meta.env.VITE_API_URL ?? '/graphql';

export async function gql<TData>(query: string, variables?: Record<string, unknown>): Promise<TData> {
  const token = tokenStore.get();
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });

  const body = (await response.json().catch(() => null)) as {
    data?: TData;
    errors?: { message: string; extensions?: { code?: string; originalError?: { message?: string | string[] } } }[];
  } | null;

  const error = body?.errors?.[0];
  if (error) {
    // ValidationPipe puts field messages in originalError.message.
    const detail = error.extensions?.originalError?.message;
    const message = Array.isArray(detail) ? detail.join(' ') : error.message;
    throw new ApiError(message, error.extensions?.code);
  }
  if (!response.ok || !body?.data) {
    throw new ApiError('Could not reach Shelf Story. Please try again.', undefined);
  }
  return body.data;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'member';
}

export const USER_FIELDS = 'id name email role';
