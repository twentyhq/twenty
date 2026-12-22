/* @license Enterprise */
import Cloudflare from 'cloudflare';
import { type CustomHostnameCreateParams } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { type CloudflareCustomHostnameDriverOptions } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/types/cloudflare-custom-hostname-driver-options.type';
import { fromCloudflareToCustomHostname } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/from-cloudflare-to-custom-hostname.util';
import {
  type CustomHostnameIdInput,
  type CustomHostnameInput,
  type CustomHostnameDriver,
} from 'src/engine/core-modules/custom-hostname/drivers/types/custom-hostname-driver.type';
import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';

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

export class CloudflareCustomHostnameDriver implements CustomHostnameDriver {
  private readonly cloudflareClient: Cloudflare;

  constructor(private readonly options: CloudflareCustomHostnameDriverOptions) {
    this.cloudflareClient = new Cloudflare({ apiToken: options.apiKey });
  }

  async findHostnames({
    hostname,
    isPublicDomain,
  }: CustomHostnameInput): Promise<CustomHostname[]> {
    const { result } = await this.cloudflareClient.customHostnames.list({
      zone_id: this.getZoneId(isPublicDomain),
      hostname,
    });

    return result.map((cloudflareCustomHostname) =>
      fromCloudflareToCustomHostname({
        cloudflareCustomHostname,
        dcvDelegationId: this.options.dcvDelegationId,
      }),
    );
  }

  async createHostname({
    hostname,
    isPublicDomain,
  }: CustomHostnameInput): Promise<Pick<CustomHostname, 'id'>> {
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
  }: CustomHostnameIdInput): Promise<void> {
    await this.cloudflareClient.customHostnames.edit(hostnameId, {
      zone_id: this.getZoneId(isPublicDomain),
      ssl: SSL_PARAMS,
    });
  }

  async deleteHostname({
    hostnameId,
    isPublicDomain,
  }: CustomHostnameIdInput): Promise<void> {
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
