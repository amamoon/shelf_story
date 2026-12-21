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

export interface User {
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
  user: User;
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

export interface Invite {
  token: string;
  groupId: string;
  expiresAt: string;
}

export interface PreviewInvitePayload {
  token: string;
}

export interface InvitePreview {
  valid: boolean;
  groupName: string | null;
}

export interface ListMembersPayload {
  groupId: string;
}
