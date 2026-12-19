import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  AuthPatterns,
  type CreateInvitePayload,
  type GetUserPayload,
  type ListMembersPayload,
  type LoginPayload,
  type PreviewInvitePayload,
  type RegisterPayload,
} from '@shelf-story/contracts';
import { AuthService } from './auth.service.js';

/** The auth service's public surface: one handler per message pattern in @shelf-story/contracts. */
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @MessagePattern(AuthPatterns.register)
  register(@Payload() payload: RegisterPayload) {
    return this.auth.register(payload);
  }

  @MessagePattern(AuthPatterns.login)
  login(@Payload() payload: LoginPayload) {
    return this.auth.login(payload);
  }

  @MessagePattern(AuthPatterns.getUser)
  getUser(@Payload() payload: GetUserPayload) {
    return this.auth.getUser(payload.userId);
  }

  @MessagePattern(AuthPatterns.listMembers)
  listMembers(@Payload() payload: ListMembersPayload) {
    return this.auth.listMembers(payload.groupId);
  }

  @MessagePattern(AuthPatterns.createInvite)
  createInvite(@Payload() payload: CreateInvitePayload) {
    return this.auth.createInvite(payload.userId);
  }

  @MessagePattern(AuthPatterns.previewInvite)
  previewInvite(@Payload() payload: PreviewInvitePayload) {
    return this.auth.previewInvite(payload.token);
  }
}
