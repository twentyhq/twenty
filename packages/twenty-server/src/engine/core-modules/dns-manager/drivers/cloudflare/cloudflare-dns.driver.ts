/* @license Enterprise */
import Cloudflare from 'cloudflare';
import { type CustomHostnameCreateParams } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { type CloudflareDnsDriverOptions } from 'src/engine/core-modules/dns-manager/drivers/cloudflare/types/cloudflare-dns-driver-options.type';
import { fromCloudflareCustomHostnameToDnsHostname } from 'src/engine/core-modules/dns-manager/drivers/cloudflare/utils/from-cloudflare-custom-hostname-to-dns-hostname.util';
import {
  type DnsHostnameIdInput,
  type DnsHostnameNameInput,
  type DnsManagerDriver,
} from 'src/engine/core-modules/dns-manager/drivers/types/dns-manager-driver.type';
import { type DnsHostname } from 'src/engine/core-modules/dns-manager/types/dns-hostname.type';

const SSL_PARAMS: CustomHostnameCreateParams['ssl'] = {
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

export class CloudflareDnsDriver implements DnsManagerDriver {
  private readonly cloudflareClient: Cloudflare;

  constructor(private readonly options: CloudflareDnsDriverOptions) {
    this.cloudflareClient = new Cloudflare({ apiToken: options.apiKey });
  }

  async findHostnames({
    hostname,
    isPublicDomain,
  }: DnsHostnameNameInput): Promise<DnsHostname[]> {
    const { result } = await this.cloudflareClient.customHostnames.list({
      zone_id: this.getZoneId(isPublicDomain),
      hostname,
    });

    return result.map((customHostname) =>
      fromCloudflareCustomHostnameToDnsHostname({
        customHostname,
        dcvDelegationId: this.options.dcvDelegationId,
      }),
    );
  }

  async createHostname({
    hostname,
    isPublicDomain,
  }: DnsHostnameNameInput): Promise<Pick<DnsHostname, 'id'>> {
    const { id } = await this.cloudflareClient.customHostnames.create({
      zone_id: this.getZoneId(isPublicDomain),
      hostname,
      ssl: SSL_PARAMS,
    });

    return { id };
  }

  async restartHostnameValidation({
    hostnameId,
    isPublicDomain,
  }: DnsHostnameIdInput): Promise<void> {
    await this.cloudflareClient.customHostnames.edit(hostnameId, {
      zone_id: this.getZoneId(isPublicDomain),
      ssl: SSL_PARAMS,
    });
  }

  async deleteHostname({
    hostnameId,
    isPublicDomain,
  }: DnsHostnameIdInput): Promise<void> {
    await this.cloudflareClient.customHostnames.delete(hostnameId, {
      zone_id: this.getZoneId(isPublicDomain),
    });
  }

  private getZoneId(isPublicDomain?: boolean): string {
    return isPublicDomain
      ? this.options.publicDomainZoneId
      : this.options.zoneId;
  }
}
