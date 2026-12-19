import type { ClientProxy } from '@nestjs/microservices';
import { isRpcErrorBody, type RpcErrorBody } from '@shelf-story/contracts';
import { GraphQLError } from 'graphql';
import { firstValueFrom, timeout } from 'rxjs';

const RPC_TIMEOUT_MS = 5000;

/**
 * Sends one message to a service and waits for its reply.
 * Service errors ({ code, message }) become GraphQL errors with the same code,
 * so the web app can show the message and branch on `extensions.code`.
 */
export async function send<TResult, TPayload>(
  client: ClientProxy,
  pattern: { cmd: string },
  payload: TPayload,
): Promise<TResult> {
  try {
    return await firstValueFrom(client.send<TResult, TPayload>(pattern, payload).pipe(timeout(RPC_TIMEOUT_MS)));
  } catch (error) {
    throw toGraphQLError(error);
  }
}

export function toGraphQLError(error: unknown): GraphQLError {
  if (isRpcErrorBody(error)) {
    return new GraphQLError(error.message, { extensions: { code: (error as RpcErrorBody).code } });
  }
  return new GraphQLError('Something went wrong. Please try again.', {
    extensions: { code: 'INTERNAL_SERVER_ERROR' },
    originalError: error instanceof Error ? error : undefined,
  });
}
