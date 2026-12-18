import { BaseEntity, TableColumnBinding } from './BaseEntity';

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'INVITED';
export type UserRole = 'ADMIN' | 'USER' | 'INVITED';
export type UserType = 'DEFAULT' | 'EXTERNAL' | 'INTERNAL';

export class UserEntity extends BaseEntity {
  id?: number | string | null;
  username?: string;
  password?: string;
  email?: string;
  name?: string;
  status?: UserStatus;
  role?: UserRole;
  type?: UserType;
  isExternal?: boolean;
  inProfile?: boolean;
  userProjects?: unknown[];

  private static readonly TABLE_BINDINGS: Record<string, TableColumnBinding> = {
    name: { column: 'User name', required: true },
    email: { column: 'Email', required: true },
    role: { column: 'TestTrack role', required: false },
  };

  static toEntity(row: Record<string, string>): UserEntity {
    return this.mapRowToEntity(row, UserEntity, this.TABLE_BINDINGS);
  }
}
