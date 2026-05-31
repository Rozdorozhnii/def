export const USER_ROLES = ['author', 'translator', 'admin', 'super_admin'] as const;
export type UserRole = typeof USER_ROLES[number];

// Const-as-enum: shares the `UserRole` name with the type above via TS
// declaration merging, so callers use `UserRole.ADMIN` for values and
// `: UserRole` for the type. Replaces the api-side `enum UserRole` so api and
// web share a single source of truth.
export const UserRole = {
  AUTHOR: 'author',
  TRANSLATOR: 'translator',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
} as const satisfies Record<string, UserRole>;

export const ROLE_LABEL: Record<UserRole, string> = {
  author: 'Author',
  translator: 'Translator',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isEmailVerified: boolean;
  role: UserRole | null;
  locales: string[];
}
