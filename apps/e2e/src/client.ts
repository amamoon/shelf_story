import { GATEWAY_URL } from './env.js';

export class GqlError extends Error {
  constructor(
    message: string,
    readonly code: string | undefined,
  ) {
    super(message);
  }
}

/** One signed-in (or anonymous) person talking to the gateway. */
export class Client {
  constructor(private token?: string) {}

  async gql<T = Record<string, any>>(query: string, variables?: Record<string, unknown>): Promise<T> {
    const res = await fetch(GATEWAY_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });
    const body = (await res.json()) as { data?: T; errors?: { message: string; extensions?: { code?: string } }[] };
    if (body.errors?.length) throw new GqlError(body.errors[0].message, body.errors[0].extensions?.code);
    return body.data as T;
  }

  /** Runs the query and returns the error code it fails with. */
  async errorCode(query: string, variables?: Record<string, unknown>): Promise<string | undefined> {
    try {
      await this.gql(query, variables);
    } catch (e) {
      if (e instanceof GqlError) return e.code;
      throw e;
    }
    throw new Error('Expected the request to fail');
  }

  static async login(email: string, password: string): Promise<Client> {
    const { login } = await new Client().gql<{ login: { token: string } }>(
      `mutation($input: LoginInput!) { login(input: $input) { token } }`,
      { input: { email, password } },
    );
    return new Client(login.token);
  }
}

/** Has `admin` invite a new member and returns them signed in. */
export async function invite(admin: Client, name: string, email: string): Promise<Client> {
  const { createInvite } = await admin.gql<{ createInvite: { token: string } }>(`mutation { createInvite { token } }`);
  const { register } = await new Client().gql<{ register: { token: string } }>(
    `mutation($input: RegisterInput!) { register(input: $input) { token } }`,
    { input: { inviteToken: createInvite.token, name, email, password: `${name}-password` } },
  );
  return new Client(register.token);
}

export function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
