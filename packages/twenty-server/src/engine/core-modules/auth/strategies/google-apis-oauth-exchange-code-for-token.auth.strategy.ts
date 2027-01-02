import { Injectable } from '@nestjs/common';

import {
  type Profile as GoogleProfile,
  type VerifyCallback,
} from 'passport-google-oauth20';

import { GoogleAPIsOauthCommonStrategy } from 'src/engine/core-modules/auth/strategies/google-apis-oauth-common.auth.strategy';
import { type APIsOAuthRequest } from 'src/engine/core-modules/auth/types/apis-oauth-request.type';
import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { buildApisOauthUser } from 'src/engine/core-modules/auth/utils/build-apis-oauth-user.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class GoogleAPIsOauthExchangeCodeForTokenStrategy extends GoogleAPIsOauthCommonStrategy {
  constructor(twentyConfigService: TwentyConfigService) {
    super(twentyConfigService);
  }

  async validate(
    request: APIsOAuthRequest,
    accessToken: PlaintextString,
    refreshToken: PlaintextString,
    profile: GoogleProfile,
    done: VerifyCallback,
  ): Promise<void> {
    done(
      null,
      buildApisOauthUser({ request, accessToken, refreshToken, profile }),
    );
  }
}
