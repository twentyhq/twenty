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
import { type CustomHostnameInput } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-input.type';
import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';
import { type UpdateCustomHostnameInput } from 'src/engine/core-modules/custom-hostname/types/update-custom-hostname-input.type';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';

@Injectable()
export class CustomHostnameService {
  constructor(
    private readonly customHostnameDriverFactory: CustomHostnameDriverFactory,
    private readonly domainServerConfigService: DomainServerConfigService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  isConfigured(): boolean {
    return isDefined(this.customHostnameDriverFactory.getCurrentDriver());
  }

  async registerHostname({ hostname, isPublicDomain }: CustomHostnameInput) {
    const driver = this.customHostnameDriverFactory.getCurrentDriverOrThrow();

    if (isDefined(await this.getHostnameId({ hostname, isPublicDomain }))) {
      throw new CustomHostnameException(
        'Hostname already registered',
        CustomHostnameExceptionCode.HOSTNAME_ALREADY_REGISTERED,
        { userFriendlyMessage: msg`Domain is already registered` },
      );
    }

    return driver.createHostname({ hostname, isPublicDomain });
  }

  async getHostnameWithRecords({
    hostname,
    isPublicDomain,
  }: CustomHostnameInput): Promise<DomainValidRecords | undefined> {
    if (
      isPublicDomain &&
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

    const customHostname = await this.findHostnameOrThrow({
      hostname,
      isPublicDomain,
    });

    if (!isDefined(customHostname)) {
      return undefined;
    }

    return {
      id: customHostname.id,
      domain: customHostname.hostname,
      records: this.getCnameRecords({ customHostname, isPublicDomain }),
    };
  }

  getCnameRecords({
    customHostname: { hostname, certificateCnameRecord, recordStatuses },
    isPublicDomain,
  }: {
    customHostname: Pick<
      CustomHostname,
      'hostname' | 'certificateCnameRecord' | 'recordStatuses'
    >;
    isPublicDomain?: boolean;
  }): DomainValidRecords['records'] {
    return [
      {
        validationType: 'redirection' as const,
        type: 'cname',
        status: recordStatuses.redirection,
        key: hostname,
        value: isPublicDomain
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
    ];
  }

  async updateHostname({
    fromHostname,
    toHostname,
    isPublicDomain,
  }: UpdateCustomHostnameInput) {
    await this.deleteHostnameIfExists({
      hostname: fromHostname,
      isPublicDomain,
    });

    return this.registerHostname({ hostname: toHostname, isPublicDomain });
  }

  async refreshHostname({ hostname, isPublicDomain }: CustomHostnameInput) {
    const driver = this.customHostnameDriverFactory.getCurrentDriverOrThrow();

    const publicDomainWithRecords = await this.getHostnameWithRecords({
      hostname,
      isPublicDomain,
    });

    assertIsDefinedOrThrow(publicDomainWithRecords);

    await driver.restartHostnameValidation({
      hostnameId: publicDomainWithRecords.id,
      isPublicDomain,
    });

    return publicDomainWithRecords;
  }

  async repairHostname(input: CustomHostnameInput): Promise<string> {
    const driver = this.customHostnameDriverFactory.getCurrentDriverOrThrow();

    const customHostnames = await driver.findHostnames(input);

    const liveHostname = customHostnames.find(({ isDeleted }) => !isDeleted);

    if (isDefined(liveHostname)) {
      await driver.restartHostnameValidation({
        hostnameId: liveHostname.id,
        isPublicDomain: input.isPublicDomain,
      });

      return liveHostname.id;
    }

    // A deleted hostname stays listed and blocks registering the same name again.
    for (const deletedHostname of customHostnames) {
      await driver.deleteHostname({
        hostnameId: deletedHostname.id,
        isPublicDomain: input.isPublicDomain,
      });
    }

    const createdHostname = await driver.createHostname(input);

    return createdHostname.id;
  }

  async deleteHostnameSilently(input: CustomHostnameInput) {
    this.customHostnameDriverFactory.getCurrentDriverOrThrow();

    try {
      await this.deleteHostnameIfExists(input);
    } catch (error) {
      this.exceptionHandlerService.captureExceptions([error]);
    }
  }

  async deleteHostnameIfExists({
    hostname,
    isPublicDomain,
  }: CustomHostnameInput) {
    const driver = this.customHostnameDriverFactory.getCurrentDriverOrThrow();

    const hostnameId = await this.getHostnameId({ hostname, isPublicDomain });

    if (isDefined(hostnameId)) {
      await driver.deleteHostname({ hostnameId, isPublicDomain });
    }
  }

  async isHostnameWorking(input: CustomHostnameInput) {
    const customHostname = await this.findHostnameOrThrow(input);

    return (
      customHostname?.recordStatuses.redirection === 'success' &&
      customHostname.recordStatuses.ssl === 'success'
    );
  }

  async getHostnameId(input: CustomHostnameInput) {
    const customHostname = await this.findHostnameOrThrow(input);

    return customHostname?.id;
  }

  async getHostnamesByName(): Promise<Map<string, CustomHostname>> {
    const customHostnames = await this.customHostnameDriverFactory
      .getCurrentDriverOrThrow()
      .listHostnames();

    const hostnamesByName = new Map<string, CustomHostname>();

    for (const customHostname of customHostnames) {
      const { hostname, isDeleted } = customHostname;

      if (!isDeleted || !hostnamesByName.has(hostname)) {
        hostnamesByName.set(hostname, customHostname);
      }
    }

    return hostnamesByName;
  }

  async findHostnameOrThrow({
    hostname,
    isPublicDomain,
  }: CustomHostnameInput): Promise<CustomHostname | undefined> {
    const customHostnames = await this.customHostnameDriverFactory
      .getCurrentDriverOrThrow()
      .findHostnames({ hostname, isPublicDomain });

    const liveHostnames = customHostnames.filter(({ isDeleted }) => !isDeleted);

    if (liveHostnames.length > 1) {
      const hostnameCount = liveHostnames.length;
      const domainName = hostname;

      throw new CustomHostnameException(
        'More than one custom hostname found',
        CustomHostnameExceptionCode.MULTIPLE_HOSTNAMES_FOUND,
        {
          userFriendlyMessage: msg`${hostnameCount} hostnames found for domain "${domainName}". Expect 1`,
        },
      );
    }

    return liveHostnames[0] ?? customHostnames[0];
  }
}
