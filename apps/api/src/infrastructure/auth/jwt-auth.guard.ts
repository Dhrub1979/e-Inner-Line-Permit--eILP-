import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Reusable guard that enforces a valid Keycloak bearer token. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
