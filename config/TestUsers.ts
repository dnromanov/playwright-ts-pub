import { TestConfig } from './TestConfig';

export type UserRole = 'Admin' | 'Manager' | 'User' | 'Viewer';

export interface TestUser {
  role: UserRole;
  name: string;
  email: string;
  password: string;
}

const USER_ROLES: UserRole[] = ['Admin', 'Manager', 'User', 'Viewer'];

export function getUserByRole(role: string): TestUser {
  if (!USER_ROLES.includes(role as UserRole)) {
    throw new Error(`Unknown user role "${role}". Expected one of: ${USER_ROLES.join(', ')}`);
  }

  switch (role as UserRole) {
    case 'Admin':
      return {
        role: 'Admin',
        name: TestConfig.getAdminName(),
        email: TestConfig.getAdminEmail(),
        password: TestConfig.getAdminPassword(),
      };
    case 'Manager':
      return {
        role: 'Manager',
        name: TestConfig.getManagerName(),
        email: TestConfig.getManagerEmail(),
        password: TestConfig.getManagerPassword(),
      };
    case 'User':
      return {
        role: 'User',
        name: TestConfig.getUserName(),
        email: TestConfig.getUserEmail(),
        password: TestConfig.getUserPassword(),
      };
    case 'Viewer':
      return {
        role: 'Viewer',
        name: TestConfig.getViewerName(),
        email: TestConfig.getViewerEmail(),
        password: TestConfig.getViewerPassword(),
      };
  }
}
