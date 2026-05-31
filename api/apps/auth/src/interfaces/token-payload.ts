import { UserRole } from '@defenders/contracts';

export interface TokenPayload {
  userId: string;
  sessionId: string;
  role: UserRole | null;
  locales: string[];
}
