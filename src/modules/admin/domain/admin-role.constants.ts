export const ADMIN_ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  EDITOR: 'EDITOR',
  AUTHOR: 'AUTHOR',
  FINANCE_MANAGER: 'FINANCE_MANAGER',
} as const;

export type AdminRole = (typeof ADMIN_ROLES)[keyof typeof ADMIN_ROLES];

export function normalizeAdminRole(role?: string): AdminRole {
  const normalizedRole = String(role || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  if (normalizedRole === ADMIN_ROLES.SUPER_ADMIN) {
    return ADMIN_ROLES.SUPER_ADMIN;
  }

  if (normalizedRole === ADMIN_ROLES.FINANCE_MANAGER) {
    return ADMIN_ROLES.FINANCE_MANAGER;
  }

  if (normalizedRole === ADMIN_ROLES.AUTHOR) {
    return ADMIN_ROLES.AUTHOR;
  }

  return ADMIN_ROLES.EDITOR;
}

export function isSuperAdmin(role?: string): boolean {
  return normalizeAdminRole(role) === ADMIN_ROLES.SUPER_ADMIN;
}
