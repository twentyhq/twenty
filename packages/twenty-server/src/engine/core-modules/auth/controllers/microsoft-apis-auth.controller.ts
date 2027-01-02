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
  AppPath,
  ConnectedAccountProvider,
} from 'twenty-shared/types';

import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { MicrosoftAPIsOauthExchangeCodeForTokenGuard } from 'src/engine/core-modules/auth/guards/microsoft-apis-oauth-exchange-code-for-token.guard';
import { MicrosoftAPIsOauthRequestCodeGuard } from 'src/engine/core-modules/auth/guards/microsoft-apis-oauth-request-code.guard';
import { MailboxOAuthCallbackService } from 'src/engine/core-modules/auth/services/mailbox-oauth-callback.service';
import { MicrosoftAPIsService } from 'src/engine/core-modules/auth/services/microsoft-apis.service';
import { APIsOAuthRequest } from 'src/engine/core-modules/auth/types/apis-oauth-request.type';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { PublicEndpointGuard } from 'src/engine/guards/public-endpoint.guard';

@Controller(`${ApiPath.Auth}/microsoft-apis`)
@UseFilters(AuthRestApiExceptionFilter)
export class MicrosoftAPIsAuthController {
  constructor(
    private readonly microsoftAPIsService: MicrosoftAPIsService,
    private readonly mailboxOAuthCallbackService: MailboxOAuthCallbackService,
  ) {}

  @Get()
  @UseGuards(
    MicrosoftAPIsOauthRequestCodeGuard,
    PublicEndpointGuard,
    NoPermissionGuard,
  )
  async MicrosoftAuth() {
    return;
  }

  @Get('get-access-token')
  @UseGuards(
    MicrosoftAPIsOauthExchangeCodeForTokenGuard,
    PublicEndpointGuard,
    NoPermissionGuard,
  )
  async MicrosoftAuthGetAccessToken(
    @Req() req: APIsOAuthRequest,
    @Res() res: Response,
  ) {
    return res.redirect(
      await this.mailboxOAuthCallbackService.connectAndBuildRedirectUrl({
        user: req.user,
        provider: ConnectedAccountProvider.MICROSOFT,
        connect: (input) =>
          this.microsoftAPIsService.refreshMicrosoftRefreshToken(input),
        missingEmailMessage:
          'No email - Ask your Azure Entra Admin to add you one on top of your User Principal Name',
        errorPathname: AppPath.Verify,
      }),
    );
  }
}
