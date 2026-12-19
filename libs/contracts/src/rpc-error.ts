/**
 * Errors crossing the TCP boundary are plain objects. Services throw an
 * RpcException with this shape, and the gateway maps `code` to a GraphQL error.
 */
export type RpcErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT';

export interface RpcErrorBody {
  code: RpcErrorCode;
  message: string;
}

export function isRpcErrorBody(value: unknown): value is RpcErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'message' in value
  );
}
