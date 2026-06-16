import { SetMetadata } from '@nestjs/common';
import type { AppRole } from './roles';

export const ROLES_KEY = 'roles';

/** Restrict a route to the given realm roles (super-admin always allowed). */
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
