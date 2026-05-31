import { IsEnum, IsOptional } from 'class-validator';

import { UserRole } from '@defenders/contracts';

export class AssignRoleDto {
  // null removes the role (revokes all staff access)
  @IsOptional()
  @IsEnum(UserRole)
  role: UserRole | null;
}
