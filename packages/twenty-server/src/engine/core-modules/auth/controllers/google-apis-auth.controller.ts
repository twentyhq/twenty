import {
  Controller,
  Get,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';

import { Response } from 'express';
import {
  ApiPath,
  ConnectedAccountProvider,
  SettingsPath,
} from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';

import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { GoogleAPIsOauthExchangeCodeForTokenGuard } from 'src/engine/core-modules/auth/guards/google-apis-oauth-exchange-code-for-token.guard';
import { GoogleAPIsOauthRequestCodeGuard } from 'src/engine/core-modules/auth/guards/google-apis-oauth-request-code.guard';
import { MailboxOAuthCallbackService } from 'src/engine/core-modules/auth/services/mailbox-oauth-callback.service';
import { GoogleAPIsService } from 'src/engine/core-modules/auth/services/google-apis.service';
import { APIsOAuthRequest } from 'src/engine/core-modules/auth/types/apis-oauth-request.type';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { PublicEndpointGuard } from 'src/engine/guards/public-endpoint.guard';

@Controller(`${ApiPath.Auth}/google-apis`)
@UseFilters(AuthRestApiExceptionFilter)
export class GoogleAPIsAuthController {
  constructor(
    private readonly googleAPIsService: GoogleAPIsService,
    private readonly mailboxOAuthCallbackService: MailboxOAuthCallbackService,
  ) {}

  @Get()
  @UseGuards(
    GoogleAPIsOauthRequestCodeGuard,
    PublicEndpointGuard,
    NoPermissionGuard,
  )
  async googleAuth() {
    return;
  }

  @Get('get-access-token')
  @UseGuards(
    GoogleAPIsOauthExchangeCodeForTokenGuard,
    PublicEndpointGuard,
    NoPermissionGuard,
  )
  async googleAuthGetAccessToken(
    @Req() req: APIsOAuthRequest,
    @Res() res: Response,
  ) {
    return res.redirect(
      await this.mailboxOAuthCallbackService.connectAndBuildRedirectUrl({
        user: req.user,
        provider: ConnectedAccountProvider.GOOGLE,
        connect: (input) =>
          this.googleAPIsService.refreshGoogleRefreshToken(input),
        errorPathname: getSettingsPath(SettingsPath.AppPreferences),
      }),
    );
  }
}
