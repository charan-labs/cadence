export interface AuthUser {
  id: string;
  fullName: string;
  username: string | null;
  email: string;
  department: string;
  designation: string;
  isVerified: boolean;
  roleId: string;
  role: string;
  roleRank: number;
  isProtected: boolean;
  permissions: string[];
  createdAt: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}
