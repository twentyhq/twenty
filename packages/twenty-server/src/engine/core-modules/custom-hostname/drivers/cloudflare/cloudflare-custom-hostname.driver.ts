/* @license Enterprise */
import Cloudflare from 'cloudflare';

import { CLOUDFLARE_SSL_PARAMS } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/constants/cloudflare-ssl-params.constant';
import { type CloudflareCustomHostnameDriverOptions } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/types/cloudflare-custom-hostname-driver-options.type';
import { getCloudflareCertificateCnameRecord } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-cloudflare-certificate-cname-record.util';
import { getCloudflareRedirectionStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-cloudflare-redirection-status.util';
import { getCloudflareSslStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-cloudflare-ssl-status.util';
import { type CustomHostnameDriver } from 'src/engine/core-modules/custom-hostname/drivers/types/custom-hostname-driver.type';
import { type CustomHostnameIdInput } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-id-input.type';
import { type CustomHostnameInput } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-input.type';
import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';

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

    return result.map((customHostname) => ({
      id: customHostname.id,
      hostname: customHostname.hostname,
      certificateCnameRecord: getCloudflareCertificateCnameRecord({
        hostname: customHostname.hostname,
        ssl: customHostname.ssl,
        dcvDelegationId: this.options.dcvDelegationId,
      }),
      recordStatuses: {
        redirection: getCloudflareRedirectionStatus(customHostname),
        ssl: getCloudflareSslStatus(customHostname.ssl),
      },
    }));
  }

  async createHostname({
    hostname,
    isPublicDomain,
  }: CustomHostnameInput): Promise<Pick<CustomHostname, 'id'>> {
    const { id } = await this.cloudflareClient.customHostnames.create({
      zone_id: this.getZoneId(isPublicDomain),
      hostname,
      ssl: CLOUDFLARE_SSL_PARAMS,
    });

    return { id };
  }

  async restartHostnameValidation({
    hostnameId,
    isPublicDomain,
  }: CustomHostnameIdInput): Promise<void> {
    await this.cloudflareClient.customHostnames.edit(hostnameId, {
      zone_id: this.getZoneId(isPublicDomain),
      ssl: CLOUDFLARE_SSL_PARAMS,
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
