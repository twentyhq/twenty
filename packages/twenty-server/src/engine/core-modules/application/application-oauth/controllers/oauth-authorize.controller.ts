import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';

import { type Request, type Response } from 'express';
import { ApiPath, AppPath } from 'twenty-shared/types';

import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { PublicEndpointGuard } from 'src/engine/guards/public-endpoint.guard';
import { cleanServerUrl } from 'src/utils/clean-server-url';
import { getRequestBaseUrl } from 'src/utils/get-request-base-url.util';

@Controller(ApiPath.OAuth)
export class OAuthAuthorizeController {
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly domainServerConfigService: DomainServerConfigService,
  ) {}

  // RFC 9207: the issuer is fixed here, where the client entered, so `iss` survives the consent page's workspace domain redirects
  @Get('authorize')
  @UseGuards(PublicEndpointGuard, NoPermissionGuard)
  redirectToConsentPage(@Req() request: Request, @Res() response: Response) {
    const issuer = getRequestBaseUrl(request);
    // The API-only SERVER_URL has no frontend /authorize route
    const consentPageBase = this.isApiHost(request)
      ? cleanServerUrl(this.domainServerConfigService.getBaseUrl().toString())
      : issuer;
    const consentPageUrl = new URL(`${consentPageBase}${AppPath.Authorize}`);
    const searchParams = new URL(request.originalUrl, issuer).searchParams;

    searchParams.set('iss', issuer);
    consentPageUrl.search = searchParams.toString();

    response.setHeader('Cache-Control', 'no-store');

    return response.redirect(302, consentPageUrl.toString());
  }

  private isApiHost(request: Request): boolean {
    const serverUrl = this.twentyConfigService.get('SERVER_URL');

    return request.get('host') === new URL(serverUrl).host;
  }
}
