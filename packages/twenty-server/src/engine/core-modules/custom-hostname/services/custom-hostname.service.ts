/* @license Enterprise */
import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { CustomHostnameDriverFactory } from 'src/engine/core-modules/custom-hostname/custom-hostname-driver.factory';
import { type DomainValidRecords } from 'src/engine/core-modules/custom-hostname/dtos/domain-valid-records';
import {
  CustomHostnameException,
  CustomHostnameExceptionCode,
} from 'src/engine/core-modules/custom-hostname/exceptions/custom-hostname.exception';
import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';

type CustomHostnameOptions = {
  isPublicDomain?: boolean;
};

@Injectable()
export class CustomHostnameService {
  constructor(
    private readonly customHostnameDriverFactory: CustomHostnameDriverFactory,
    private readonly domainServerConfigService: DomainServerConfigService,
  ) {}

  isConfigured(): boolean {
    return isDefined(this.customHostnameDriverFactory.getCurrentDriver());
  }

  async registerHostname(
    customDomain: string,
    options?: CustomHostnameOptions,
  ) {
    const driver = this.customHostnameDriverFactory.getCurrentDriverOrThrow();

    if (isDefined(await this.getHostnameId(customDomain, options))) {
      throw new CustomHostnameException(
        'Hostname already registered',
        CustomHostnameExceptionCode.HOSTNAME_ALREADY_REGISTERED,
        { userFriendlyMessage: msg`Domain is already registered` },
      );
    }

    return driver.createHostname({ hostname: customDomain, ...options });
  }

  async getHostnameWithRecords(
    domain: string,
    options?: CustomHostnameOptions,
  ): Promise<DomainValidRecords | undefined> {
    if (
      options?.isPublicDomain &&
      !isDefined(this.domainServerConfigService.getPublicDomainUrl().hostname)
    ) {
      throw new CustomHostnameException(
        'Missing public domain URL',
        CustomHostnameExceptionCode.MISSING_PUBLIC_DOMAIN_URL,
        {
          userFriendlyMessage: msg`Public domain URL is not defined. Please set the PUBLIC_DOMAIN_URL environment variable`,
        },
      );
    }

    const customHostname = await this.findHostname(domain, options);

    if (!isDefined(customHostname)) {
      return undefined;
    }

    const { id, hostname, certificateCnameRecord, recordStatuses } =
      customHostname;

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
          key: certificateCnameRecord.key,
          value: certificateCnameRecord.value,
        },
      ],
    };
  }

  async updateHostname(
    fromHostname: string,
    toHostname: string,
    options?: CustomHostnameOptions,
  ) {
    await this.deleteHostnameIfExists({ hostname: fromHostname, options });

    return this.registerHostname(toHostname, options);
  }

  async refreshHostname(hostname: string, options?: CustomHostnameOptions) {
    const driver = this.customHostnameDriverFactory.getCurrentDriverOrThrow();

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

  async deleteHostnameSilently(
    hostname: string,
    options?: CustomHostnameOptions,
  ) {
    this.customHostnameDriverFactory.getCurrentDriverOrThrow();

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
    options?: CustomHostnameOptions;
  }) {
    const driver = this.customHostnameDriverFactory.getCurrentDriverOrThrow();

    const hostnameId = await this.getHostnameId(hostname, options);

    if (isDefined(hostnameId)) {
      await driver.deleteHostname({ hostnameId, ...options });
    }
  }

  async isHostnameWorking(hostname: string, options?: CustomHostnameOptions) {
    const customHostname = await this.findHostname(hostname, options);

    return (
      customHostname?.recordStatuses.redirection === 'success' &&
      customHostname.recordStatuses.ssl === 'success'
    );
  }

  async getHostnameId(hostname: string, options?: CustomHostnameOptions) {
    const customHostname = await this.findHostname(hostname, options);

    return customHostname?.id;
  }

  private async findHostname(
    hostname: string,
    options?: CustomHostnameOptions,
  ): Promise<CustomHostname | undefined> {
    const customHostnames = await this.customHostnameDriverFactory
      .getCurrentDriverOrThrow()
      .findHostnames({ hostname, ...options });

    if (customHostnames.length > 1) {
      const hostnameCount = customHostnames.length;
      const domainName = hostname;

      throw new CustomHostnameException(
        'More than one custom hostname found',
        CustomHostnameExceptionCode.MULTIPLE_HOSTNAMES_FOUND,
        {
          userFriendlyMessage: msg`${hostnameCount} hostnames found for domain "${domainName}". Expect 1`,
        },
      );
    }

    return customHostnames[0];
  }
}
