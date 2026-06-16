import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { KeycloakJwtPayload } from './jwt.strategy';

/** Injects the authenticated Keycloak token payload into a handler. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): KeycloakJwtPayload => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user: KeycloakJwtPayload }>();
    return request.user;
  },
);
