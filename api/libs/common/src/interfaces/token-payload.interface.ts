import { UserRole } from '@defenders/contracts';

export interface JwtAccessPayload {
  userId: string;
  sessionId: string;
  role: UserRole | null;
  locales: string[];
}
