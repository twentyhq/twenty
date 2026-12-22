/* @license Enterprise */
import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { CloudflareCustomHostnameDriver } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/cloudflare-custom-hostname.driver';
import { type CustomHostnameDriver } from 'src/engine/core-modules/custom-hostname/drivers/types/custom-hostname-driver.type';
import {
  CustomHostnameException,
  CustomHostnameExceptionCode,
} from 'src/engine/core-modules/custom-hostname/exceptions/custom-hostname.exception';
import { DriverFactoryBase } from 'src/engine/core-modules/twenty-config/dynamic-factory.base';
import { ConfigVariablesGroup } from 'src/engine/core-modules/twenty-config/enums/config-variables-group.enum';
import { ConfigGroupHashService } from 'src/engine/core-modules/twenty-config/services/config-group-hash.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class CustomHostnameDriverFactory extends DriverFactoryBase<CustomHostnameDriver | null> {
  constructor(
    twentyConfigService: TwentyConfigService,
    configGroupHashService: ConfigGroupHashService,
  ) {
    super(twentyConfigService, configGroupHashService);
  }

  protected buildConfigKey(): string {
    return this.configGroupHashService.computeHash(
      ConfigVariablesGroup.CLOUDFLARE_CONFIG,
    );
  }

  protected createDriver(): CustomHostnameDriver {
    return new CloudflareCustomHostnameDriver({
      apiKey: this.twentyConfigService.get('CLOUDFLARE_API_KEY'),
      zoneId: this.twentyConfigService.get('CLOUDFLARE_ZONE_ID'),
      publicDomainZoneId: this.twentyConfigService.get(
        'CLOUDFLARE_PUBLIC_DOMAIN_ZONE_ID',
      ),
      dcvDelegationId: this.twentyConfigService.get(
        'CLOUDFLARE_DCV_DELEGATION_ID',
      ),
    });
  }

  getCurrentDriver(): CustomHostnameDriver | null {
    if (!isNonEmptyString(this.twentyConfigService.get('CLOUDFLARE_API_KEY'))) {
      return null;
    }

    return super.getCurrentDriver();
  }

  getCurrentDriverOrThrow(): CustomHostnameDriver {
    const driver = this.getCurrentDriver();

    if (!isDefined(driver)) {
      throw new CustomHostnameException(
        'Cloudflare instance is not defined',
        CustomHostnameExceptionCode.CLOUDFLARE_CLIENT_NOT_INITIALIZED,
        {
          userFriendlyMessage: msg`Environment variable CLOUDFLARE_API_KEY must be defined to use this feature.`,
        },
      );
    }

    return driver;
  }
}
