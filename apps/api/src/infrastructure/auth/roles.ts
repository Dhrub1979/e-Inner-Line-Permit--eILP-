/** Application roles (mapped to Keycloak realm roles of the same name). */
export const ROLES = {
  CITIZEN: 'citizen',
  DESK_OFFICER: 'desk-officer',
  SUPERVISOR: 'supervisor',
  DEPT_ADMIN: 'dept-admin',
  POLICE: 'police-verifier',
  GATE: 'gate-officer',
  DTF: 'dtf',
  SUPER_ADMIN: 'super-admin',
} as const;

export type AppRole = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: AppRole[] = Object.values(ROLES);

/** Roles allowed to review/administer permit applications. */
export const ADMIN_ROLES: AppRole[] = [
  ROLES.DESK_OFFICER,
  ROLES.SUPERVISOR,
  ROLES.DEPT_ADMIN,
  ROLES.SUPER_ADMIN,
];
