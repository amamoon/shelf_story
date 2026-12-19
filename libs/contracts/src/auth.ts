/**
 * Messages the auth service answers over NestJS TCP transport.
 * The gateway sends `{ cmd }` patterns with the matching payload type
 * and receives the matching result type.
 */
export const AuthPatterns = {
  register: { cmd: 'auth.register' },
  login: { cmd: 'auth.login' },
  getUser: { cmd: 'auth.getUser' },
  createInvite: { cmd: 'auth.createInvite' },
  previewInvite: { cmd: 'auth.previewInvite' },
  listMembers: { cmd: 'auth.listMembers' },
} as const;

export type UserRole = 'admin' | 'member';

export interface UserDto {
  id: string;
  groupId: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

/** What the JWT carries. The gateway trusts it after verifying the signature. */
export interface AuthTokenClaims {
  sub: string;
  groupId: string;
  role: UserRole;
}

export interface AuthResult {
  token: string;
  user: UserDto;
}

export interface RegisterPayload {
  inviteToken: string;
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface GetUserPayload {
  userId: string;
}

export interface CreateInvitePayload {
  /** The user asking. Only admins may create invites. */
  userId: string;
}

export interface InviteDto {
  token: string;
  groupId: string;
  expiresAt: string;
}

export interface PreviewInvitePayload {
  token: string;
}

export interface InvitePreviewDto {
  valid: boolean;
  groupName: string | null;
}

export interface ListMembersPayload {
  groupId: string;
}
