import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../infrastructure/auth/current-user.decorator';
import { JwtAuthGuard } from '../../infrastructure/auth/jwt-auth.guard';
import type { KeycloakJwtPayload } from '../../infrastructure/auth/jwt.strategy';

export interface CurrentUserResponse {
  sub: string;
  username?: string;
  email?: string;
  name?: string;
  roles: string[];
}

@ApiTags('auth')
@ApiBearerAuth()
@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeController {
  @Get()
  @ApiOperation({
    summary: 'Return the authenticated user (requires Bearer token)',
  })
  @ApiOkResponse({ description: 'The current Keycloak user.' })
  getMe(@CurrentUser() user: KeycloakJwtPayload): CurrentUserResponse {
    return {
      sub: user.sub,
      username: user.preferred_username,
      email: user.email,
      name: user.name,
      roles: user.realm_access?.roles ?? [],
    };
  }
}
