import { Inject, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { ClientProxy } from '@nestjs/microservices';
import {
  AuthPatterns,
  type AuthResult,
  type CreateInvitePayload,
  type GetUserPayload,
  type LoginPayload,
  type PreviewInvitePayload,
  type RegisterPayload,
} from '@shelf-story/contracts';
import type * as contracts from '@shelf-story/contracts';
import { send } from '../common/rpc.js';
import { AUTH_SERVICE } from '../common/services.js';
import { GATEWAY_CONFIG, type GatewayConfig } from '../config.js';
import { AuthPayload, Invite, InvitePreview, LoginInput, RegisterInput, User } from './auth.models.js';
import { CurrentUser, GqlAuthGuard } from './gql-auth.guard.js';
import type { RequestUser } from './jwt.strategy.js';

@Resolver()
export class AuthResolver {
  constructor(
    @Inject(AUTH_SERVICE) private readonly authService: ClientProxy,
    @Inject(GATEWAY_CONFIG) private readonly config: GatewayConfig,
  ) {}

  @Mutation(() => AuthPayload)
  login(@Args('input') input: LoginInput) {
    return send<AuthResult, LoginPayload>(this.authService, AuthPatterns.login, input);
  }

  @Mutation(() => AuthPayload, { description: 'Join the group using an invite link.' })
  register(@Args('input') input: RegisterInput) {
    return send<AuthResult, RegisterPayload>(this.authService, AuthPatterns.register, input);
  }

  @Query(() => InvitePreview)
  invite(@Args('token') token: string) {
    return send<contracts.InvitePreview, PreviewInvitePayload>(this.authService, AuthPatterns.previewInvite, { token });
  }

  @Query(() => User)
  @UseGuards(GqlAuthGuard)
  me(@CurrentUser() user: RequestUser) {
    return send<contracts.User, GetUserPayload>(this.authService, AuthPatterns.getUser, { userId: user.userId });
  }

  @Mutation(() => Invite, { description: 'Admin only. Creates a one-time invite link.' })
  @UseGuards(GqlAuthGuard)
  async createInvite(@CurrentUser() user: RequestUser): Promise<Invite> {
    const invite = await send<contracts.Invite, CreateInvitePayload>(this.authService, AuthPatterns.createInvite, {
      userId: user.userId,
    });
    return {
      token: invite.token,
      url: `${this.config.webOrigin}/invite/${invite.token}`,
      expiresAt: invite.expiresAt,
    };
  }
}
