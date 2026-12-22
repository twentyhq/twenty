/* @license Enterprise */

import { Controller, Post, Req, UseFilters, UseGuards } from '@nestjs/common';

import { Request } from 'express';
import { ApiPath } from 'twenty-shared/types';

import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { CloudflareSecretMatchGuard } from 'src/engine/core-modules/cloudflare/guards/cloudflare-secret.guard';
import { DnsCloudflareService } from 'src/engine/core-modules/cloudflare/services/dns-cloudflare.service';
import { CustomHostnameExceptionFilter } from 'src/engine/core-modules/custom-hostname/exceptions/custom-hostname-exception-filter';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { PublicEndpointGuard } from 'src/engine/guards/public-endpoint.guard';

@Controller()
@UseFilters(AuthRestApiExceptionFilter, CustomHostnameExceptionFilter)
export class DnsCloudflareController {
  constructor(
    protected readonly dnsCloudflareService: DnsCloudflareService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  @Post([
    `${ApiPath.Cloudflare}/custom-hostname-webhooks`,
    `${ApiPath.Webhooks}/cloudflare`,
  ])
  @UseGuards(CloudflareSecretMatchGuard, PublicEndpointGuard, NoPermissionGuard)
  async customHostnameWebhooks(@Req() req: Request) {
    const hostname = req.body?.data?.data?.hostname;

    const zoneIds = [
      this.twentyConfigService.get('CLOUDFLARE_PUBLIC_DOMAIN_ZONE_ID'),
      this.twentyConfigService.get('CLOUDFLARE_ZONE_ID'),
    ];

    // since notification are not scoped to a zone, we need to check if the zone is in the list of zones
    if (!hostname || !zoneIds.includes(req.body?.data?.metadata?.zone.id)) {
      return;
    }

    try {
      await this.dnsCloudflareService.checkHostname(hostname);
    } catch {
      return;
    }
  }
}
