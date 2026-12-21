import { RpcErrorCode } from '@shelf-story/contracts';
import { describe, expect, it } from 'vitest';
import { toGraphQLError } from './rpc.js';

describe('toGraphQLError', () => {
  it('keeps the service message and code', () => {
    const error = toGraphQLError({ code: RpcErrorCode.Forbidden, message: 'Only the admin can create invites.' });
    expect(error.message).toBe('Only the admin can create invites.');
    expect(error.extensions.code).toBe(RpcErrorCode.Forbidden);
  });

  it('hides unexpected errors behind a generic message', () => {
    const error = toGraphQLError(new Error('connect ECONNREFUSED'));
    expect(error.message).toBe('Something went wrong. Please try again.');
    expect(error.extensions.code).toBe('INTERNAL_SERVER_ERROR');
  });
});
