import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { ROLES, type AppRole } from './roles';
import type { KeycloakJwtPayload } from './jwt.strategy';

/** Enforces @Roles() against the Keycloak realm roles in the JWT. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<AppRole[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) return true;

    const request = context
      .switchToHttp()
      .getRequest<{ user?: KeycloakJwtPayload }>();
    const roles = request.user?.realm_access?.roles ?? [];

    if (roles.includes(ROLES.SUPER_ADMIN)) return true;
    if (required.some((role) => roles.includes(role))) return true;

    throw new ForbiddenException('You do not have the required role');
  }
}
