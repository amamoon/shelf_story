export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string | undefined,
  ) {
    super(message);
  }
}

const TOKEN_KEY = 'shelf-story.token';

function adoptLastSignIn(): string | null {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  return token;
}

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY) ?? adoptLastSignIn(),
  set: (token: string) => {
    sessionStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear: () => {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  },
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

export enum UserRole {
  Admin = 'admin',
  Member = 'member',
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export const USER_FIELDS = 'id name email role';
