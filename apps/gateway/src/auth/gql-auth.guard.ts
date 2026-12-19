import { createParamDecorator, Injectable, type ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthGuard } from '@nestjs/passport';
import { GraphQLError } from 'graphql';
import type { RequestUser } from './jwt.strategy.js';

/** Put on a resolver to require a signed-in user. */
@Injectable()
export class GqlAuthGuard extends AuthGuard('jwt') {
  getRequest(context: ExecutionContext) {
    return GqlExecutionContext.create(context).getContext().req;
  }

  handleRequest<TUser>(error: unknown, user: TUser): TUser {
    if (error || !user) {
      throw new GraphQLError('Please sign in.', { extensions: { code: 'UNAUTHENTICATED' } });
    }
    return user;
  }
}

/** The signed-in user, as checked by GqlAuthGuard. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestUser =>
    GqlExecutionContext.create(context).getContext().req.user,
);
