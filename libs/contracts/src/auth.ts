export const AuthPatterns = {
  register: { cmd: 'auth.register' },
  login: { cmd: 'auth.login' },
  getUser: { cmd: 'auth.getUser' },
  createInvite: { cmd: 'auth.createInvite' },
  previewInvite: { cmd: 'auth.previewInvite' },
  listMembers: { cmd: 'auth.listMembers' },
};

export enum UserRole {
  Admin = 'admin',
  Member = 'member',
}

export interface UserDto {
  id: string;
  groupId: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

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
