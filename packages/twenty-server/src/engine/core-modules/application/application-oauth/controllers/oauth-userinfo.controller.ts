import { Controller, Get, Header, UseGuards } from '@nestjs/common';

import { OAUTH_USERINFO_PATH } from 'src/engine/core-modules/application/application-oauth/constants/oauth-userinfo-path.constant';
import { type OAuthUserinfoResponse } from 'src/engine/core-modules/application/application-oauth/types/oauth-userinfo-response.type';
import { type FlatAuthContextUser } from 'src/engine/core-modules/auth/types/flat-auth-context-user.type';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { OAuthBearerGuard } from 'src/engine/guards/oauth-bearer.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

const USERINFO_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: false,
    apiKey: false,
    oauthClient: { withUser: true, withoutUser: false },
    application: { withUser: true, withoutUser: false },
  },
  requiredPermissionFlags: [],
};

@Controller(OAUTH_USERINFO_PATH)
export class OAuthUserinfoController {
  @Get()
  @Header('Cache-Control', 'no-store')
  @UseGuards(OAuthBearerGuard, AccessPolicyGuard(USERINFO_ACCESS_POLICY))
  getUserinfo(@AuthUser() user: FlatAuthContextUser): OAuthUserinfoResponse {
    return {
      sub: user.id,
      given_name: user.firstName,
      family_name: user.lastName,
      email: user.email,
      locale: user.locale,
    };
  }
}
