/* @license Enterprise */
import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { DnsManagerDriverFactory } from 'src/engine/core-modules/dns-manager/dns-manager-driver.factory';
import { type DomainValidRecords } from 'src/engine/core-modules/dns-manager/dtos/domain-valid-records';
import {
  DnsManagerException,
  DnsManagerExceptionCode,
} from 'src/engine/core-modules/dns-manager/exceptions/dns-manager.exception';
import { type DnsHostname } from 'src/engine/core-modules/dns-manager/types/dns-hostname.type';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';

type DnsManagerOptions = {
  isPublicDomain?: boolean;
};

@Injectable()
export class DnsManagerService {
  constructor(
    private readonly dnsManagerDriverFactory: DnsManagerDriverFactory,
    private readonly domainServerConfigService: DomainServerConfigService,
  ) {}

  isConfigured(): boolean {
    return isDefined(this.dnsManagerDriverFactory.getCurrentDriver());
  }

  async registerHostname(customDomain: string, options?: DnsManagerOptions) {
    const driver = this.dnsManagerDriverFactory.getCurrentDriverOrThrow();

    if (isDefined(await this.getHostnameId(customDomain, options))) {
      throw new DnsManagerException(
        'Hostname already registered',
        DnsManagerExceptionCode.HOSTNAME_ALREADY_REGISTERED,
        { userFriendlyMessage: msg`Domain is already registered` },
      );
    }

    return driver.createHostname({ hostname: customDomain, ...options });
  }

  async getHostnameWithRecords(
    domain: string,
    options?: DnsManagerOptions,
  ): Promise<DomainValidRecords | undefined> {
    if (
      options?.isPublicDomain &&
      !isDefined(this.domainServerConfigService.getPublicDomainUrl().hostname)
    ) {
      throw new DnsManagerException(
        'Missing public domain URL',
        DnsManagerExceptionCode.MISSING_PUBLIC_DOMAIN_URL,
        {
          userFriendlyMessage: msg`Public domain URL is not defined. Please set the PUBLIC_DOMAIN_URL environment variable`,
        },
      );
    }

    const dnsHostname = await this.findHostname(domain, options);

    if (!isDefined(dnsHostname)) {
      return undefined;
    }

    const { id, hostname, certificateRecord, recordStatuses } = dnsHostname;

    return {
      id,
      domain: hostname,
      records: [
        {
          validationType: 'redirection' as const,
          type: 'cname',
          status: recordStatuses.redirection,
          key: hostname,
          value: options?.isPublicDomain
            ? this.domainServerConfigService.getPublicDomainUrl().hostname
            : this.domainServerConfigService.getBaseUrl().hostname,
        },
        {
          validationType: 'ssl' as const,
          type: 'cname',
          status: recordStatuses.ssl,
          key: certificateRecord.key,
          value: certificateRecord.value,
        },
      ],
    };
  }

  async updateHostname(
    fromHostname: string,
    toHostname: string,
    options?: DnsManagerOptions,
  ) {
    await this.deleteHostnameIfExists({ hostname: fromHostname, options });

    return this.registerHostname(toHostname, options);
  }

  async refreshHostname(hostname: string, options?: DnsManagerOptions) {
    const driver = this.dnsManagerDriverFactory.getCurrentDriverOrThrow();

    const publicDomainWithRecords = await this.getHostnameWithRecords(
      hostname,
      options,
    );

    assertIsDefinedOrThrow(publicDomainWithRecords);

    await driver.restartHostnameValidation({
      hostnameId: publicDomainWithRecords.id,
      ...options,
    });

    return publicDomainWithRecords;
  }

  async deleteHostnameSilently(hostname: string, options?: DnsManagerOptions) {
    this.dnsManagerDriverFactory.getCurrentDriverOrThrow();

    try {
      await this.deleteHostnameIfExists({ hostname, options });
    } catch {
      return;
    }
  }

  async deleteHostnameIfExists({
    hostname,
    options,
  }: {
    hostname: string;
    options?: DnsManagerOptions;
  }) {
    const driver = this.dnsManagerDriverFactory.getCurrentDriverOrThrow();

    const hostnameId = await this.getHostnameId(hostname, options);

    if (isDefined(hostnameId)) {
      await driver.deleteHostname({ hostnameId, ...options });
    }
  }

  async isHostnameWorking(hostname: string, options?: DnsManagerOptions) {
    const dnsHostname = await this.findHostname(hostname, options);

    return (
      dnsHostname?.recordStatuses.redirection === 'success' &&
      dnsHostname.recordStatuses.ssl === 'success'
    );
  }

  async getHostnameId(hostname: string, options?: DnsManagerOptions) {
    const dnsHostname = await this.findHostname(hostname, options);

    return dnsHostname?.id;
  }

  private async findHostname(
    hostname: string,
    options?: DnsManagerOptions,
  ): Promise<DnsHostname | undefined> {
    const dnsHostnames = await this.dnsManagerDriverFactory
      .getCurrentDriverOrThrow()
      .findHostnames({ hostname, ...options });

    if (dnsHostnames.length > 1) {
      const hostnameCount = dnsHostnames.length;
      const domainName = hostname;

      throw new DnsManagerException(
        'More than one custom hostname found',
        DnsManagerExceptionCode.MULTIPLE_HOSTNAMES_FOUND,
        {
          userFriendlyMessage: msg`${hostnameCount} hostnames found for domain "${domainName}". Expect 1`,
        },
      );
    }

    return dnsHostnames[0];
  }
}
