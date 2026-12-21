/* @license Enterprise */
import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import Cloudflare from 'cloudflare';
import {
  type CustomHostnameCreateParams,
  type CustomHostnameListResponse,
} from 'cloudflare/resources/custom-hostnames/custom-hostnames';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type DomainValidRecords } from 'src/engine/core-modules/dns-manager/dtos/domain-valid-records';
import {
  DnsManagerException,
  DnsManagerExceptionCode,
} from 'src/engine/core-modules/dns-manager/exceptions/dns-manager.exception';
import { isDeletedCustomHostname } from 'src/engine/core-modules/dns-manager/utils/is-deleted-custom-hostname.util';
import { dnsManagerValidator } from 'src/engine/core-modules/dns-manager/validator/dns-manager.validate';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const sslDcvDelegationSchema = z.object({
  dcv_delegation_records: z
    .array(
      z.object({
        cname: z.string().optional(),
        cname_target: z.string().optional(),
      }),
    )
    .optional(),
});

type DnsManagerOptions = {
  isPublicDomain?: boolean;
};

@Injectable()
export class DnsManagerService {
  cloudflareClient?: Cloudflare;

  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly domainServerConfigService: DomainServerConfigService,
  ) {
    if (this.twentyConfigService.get('CLOUDFLARE_API_KEY')) {
      this.cloudflareClient = new Cloudflare({
        apiToken: this.twentyConfigService.get('CLOUDFLARE_API_KEY'),
      });
    }
  }

  isConfigured(): boolean {
    return isDefined(this.cloudflareClient);
  }

  async registerHostname(customDomain: string, options?: DnsManagerOptions) {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

    if (isDefined(await this.getHostnameId(customDomain, options))) {
      throw new DnsManagerException(
        'Hostname already registered',
        DnsManagerExceptionCode.HOSTNAME_ALREADY_REGISTERED,
        { userFriendlyMessage: msg`Domain is already registered` },
      );
    }

    return this.createHostname(customDomain, options);
  }

  async createHostname(customDomain: string, options?: DnsManagerOptions) {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

    try {
      return await this.cloudflareClient.customHostnames.create({
        zone_id: this.getZoneId(options),
        hostname: customDomain,
        ssl: this.sslParams,
      });
    } catch (error) {
      if (error instanceof Cloudflare.ConflictError) {
        throw new DnsManagerException(
          'Hostname already registered',
          DnsManagerExceptionCode.HOSTNAME_ALREADY_REGISTERED,
          { userFriendlyMessage: msg`Domain is already registered` },
        );
      }

      throw error;
    }
  }

  async listHostnames(
    options?: DnsManagerOptions,
  ): Promise<CustomHostnameListResponse[]> {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

    const customHostnames: CustomHostnameListResponse[] = [];

    for await (const customHostname of this.cloudflareClient.customHostnames.list(
      { zone_id: this.getZoneId(options), per_page: 1000 },
    )) {
      customHostnames.push(customHostname);
    }

    return customHostnames;
  }

  async findHostnames(
    hostname: string,
    options?: DnsManagerOptions,
  ): Promise<CustomHostnameListResponse[]> {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

    const customHostnames = await this.cloudflareClient.customHostnames.list({
      zone_id: this.getZoneId(options),
      hostname,
    });

    return customHostnames.result.filter(
      (customHostname) => customHostname.hostname === hostname,
    );
  }

  getCnameRecords({
    hostname,
    ssl,
    options,
  }: {
    hostname: string;
    ssl?: CustomHostnameListResponse['ssl'];
    options?: DnsManagerOptions;
  }) {
    const dcvRecords =
      sslDcvDelegationSchema.safeParse(ssl).data?.dcv_delegation_records?.[0];

    return {
      redirection: {
        key: hostname,
        value: options?.isPublicDomain
          ? this.domainServerConfigService.getPublicDomainUrl().hostname
          : this.domainServerConfigService.getBaseUrl().hostname,
      },
      ssl: {
        key: dcvRecords?.cname ?? `_acme-challenge.${hostname}`,
        value:
          dcvRecords?.cname_target ??
          `${hostname}.${this.twentyConfigService.get('CLOUDFLARE_DCV_DELEGATION_ID')}.dcv.cloudflare.com`,
      },
    };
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

    const customHostname = await this.getHostnameDetails(domain, options);

    if (!isDefined(customHostname)) {
      return undefined;
    }

    const { hostname, id, ssl } = customHostname;

    const statuses = this.getHostnameStatuses(customHostname);

    const cnameRecords = this.getCnameRecords({ hostname, ssl, options });

    return {
      id: id,
      domain: hostname,
      records: [
        {
          validationType: 'redirection' as const,
          type: 'cname',
          status: statuses.redirection,
          ...cnameRecords.redirection,
        },
        {
          validationType: 'ssl' as const,
          type: 'cname',
          status: statuses.ssl,
          ...cnameRecords.ssl,
        },
      ],
    };
  }

  async updateHostname(
    fromHostname: string,
    toHostname: string,
    options?: DnsManagerOptions,
  ) {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

    const fromCustomHostnameId = await this.getHostnameId(
      fromHostname,
      options,
    );

    if (fromCustomHostnameId) {
      await this.deleteHostname(fromCustomHostnameId, options);
    }

    return this.registerHostname(toHostname, options);
  }

  async refreshHostname(hostname: string, options?: DnsManagerOptions) {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

    const publicDomainWithRecords = await this.getHostnameWithRecords(
      hostname,
      options,
    );

    assertIsDefinedOrThrow(publicDomainWithRecords);

    await this.restartHostnameValidation(publicDomainWithRecords.id, options);

    return publicDomainWithRecords;
  }

  async restartHostnameValidation(
    customHostnameId: string,
    options?: DnsManagerOptions,
  ) {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

    await this.cloudflareClient.customHostnames.edit(customHostnameId, {
      zone_id: this.getZoneId(options),
      ssl: this.sslParams,
    });
  }

  async deleteHostnameSilently(hostname: string, options?: DnsManagerOptions) {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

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
    const customHostnameId = await this.getHostnameId(hostname, options);

    if (isDefined(customHostnameId)) {
      await this.deleteHostname(customHostnameId, options);
    }
  }

  async isHostnameWorking(hostname: string, options?: DnsManagerOptions) {
    const hostnameDetails = await this.getHostnameDetails(hostname, options);

    if (!isDefined(hostnameDetails)) {
      return false;
    }

    const statuses = this.getHostnameStatuses(hostnameDetails);

    return statuses.redirection === 'success' && statuses.ssl === 'success';
  }

  private get sslParams(): CustomHostnameCreateParams['ssl'] {
    return {
      method: 'txt',
      type: 'dv',
      settings: {
        http2: 'on',
        min_tls_version: '1.2',
        tls_1_3: 'on',
        ciphers: ['ECDHE-RSA-AES128-GCM-SHA256', 'AES128-SHA'],
        early_hints: 'on',
      },
      bundle_method: 'ubiquitous',
      wildcard: false,
    };
  }

  private getZoneId(options?: DnsManagerOptions): string {
    return options?.isPublicDomain
      ? this.twentyConfigService.get('CLOUDFLARE_PUBLIC_DOMAIN_ZONE_ID')
      : this.twentyConfigService.get('CLOUDFLARE_ZONE_ID');
  }

  private async getHostnameDetails(
    hostname: string,
    options?: DnsManagerOptions,
  ) {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

    const customHostnames = await this.cloudflareClient.customHostnames.list({
      zone_id: this.getZoneId(options),
      hostname: hostname,
    });

    if (customHostnames.result.length === 0) {
      return undefined;
    }

    if (customHostnames.result.length === 1) {
      return customHostnames.result[0];
    }

    const liveCustomHostnames = customHostnames.result.filter(
      (customHostname) => !isDeletedCustomHostname(customHostname),
    );

    if (liveCustomHostnames.length === 1) {
      return liveCustomHostnames[0];
    }

    const hostnameCount = customHostnames.result.length;
    const domainName = hostname;

    throw new DnsManagerException(
      'More than one custom hostname found in cloudflare',
      DnsManagerExceptionCode.MULTIPLE_HOSTNAMES_FOUND,
      {
        userFriendlyMessage: msg`${hostnameCount} hostnames found for domain "${domainName}". Expect 1`,
      },
    );
  }

  async getHostnameId(hostname: string, options?: DnsManagerOptions) {
    const customHostname = await this.getHostnameDetails(hostname, options);

    if (!isDefined(customHostname)) {
      return undefined;
    }

    return customHostname.id;
  }

  private getHostnameStatuses(customHostname: CustomHostnameListResponse) {
    const { ssl, verification_errors, created_at } = customHostname;

    return {
      redirection:
        created_at &&
        new Date().getTime() - new Date(created_at).getTime() < 1000 * 10
          ? 'pending'
          : verification_errors?.[0] ===
              'custom hostname does not CNAME to this zone.'
            ? 'error'
            : 'success',
      ssl:
        !ssl.status || ssl.status.startsWith('pending')
          ? 'pending'
          : ssl.status === 'active'
            ? 'success'
            : ssl.status,
    };
  }

  async deleteHostname(customHostnameId: string, options?: DnsManagerOptions) {
    dnsManagerValidator.isCloudflareInstanceDefined(this.cloudflareClient);

    await this.cloudflareClient.customHostnames.delete(customHostnameId, {
      zone_id: this.getZoneId(options),
    });
  }
}
