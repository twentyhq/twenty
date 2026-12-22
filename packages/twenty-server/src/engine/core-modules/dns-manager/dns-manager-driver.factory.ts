/* @license Enterprise */
import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { CloudflareDnsDriver } from 'src/engine/core-modules/dns-manager/drivers/cloudflare/cloudflare-dns.driver';
import { type DnsManagerDriver } from 'src/engine/core-modules/dns-manager/drivers/types/dns-manager-driver.type';
import {
  DnsManagerException,
  DnsManagerExceptionCode,
} from 'src/engine/core-modules/dns-manager/exceptions/dns-manager.exception';
import { DriverFactoryBase } from 'src/engine/core-modules/twenty-config/dynamic-factory.base';
import { ConfigVariablesGroup } from 'src/engine/core-modules/twenty-config/enums/config-variables-group.enum';
import { ConfigGroupHashService } from 'src/engine/core-modules/twenty-config/services/config-group-hash.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class DnsManagerDriverFactory extends DriverFactoryBase<DnsManagerDriver | null> {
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

  protected createDriver(): DnsManagerDriver {
    return new CloudflareDnsDriver({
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

  getCurrentDriver(): DnsManagerDriver | null {
    if (!isNonEmptyString(this.twentyConfigService.get('CLOUDFLARE_API_KEY'))) {
      return null;
    }

    return super.getCurrentDriver();
  }

  getCurrentDriverOrThrow(): DnsManagerDriver {
    const driver = this.getCurrentDriver();

    if (!isDefined(driver)) {
      throw new DnsManagerException(
        'Cloudflare instance is not defined',
        DnsManagerExceptionCode.CLOUDFLARE_CLIENT_NOT_INITIALIZED,
        {
          userFriendlyMessage: msg`Environment variable CLOUDFLARE_API_KEY must be defined to use this feature.`,
        },
      );
    }

    return driver;
  }
}
