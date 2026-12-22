/* @license Enterprise */
import { msg } from '@lingui/core/macro';
import Cloudflare from 'cloudflare';
import {
  assertIsDefinedOrThrow,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { CLOUDFLARE_SSL_PARAMS } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/constants/cloudflare-ssl-params.constant';
import { type CloudflareCustomHostnameDriverOptions } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/types/cloudflare-custom-hostname-driver-options.type';
import { getCloudflareCertificateCnameRecord } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-cloudflare-certificate-cname-record.util';
import { getRecordStatusFromCloudflareHostnameStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-record-status-from-cloudflare-hostname-status.util';
import { getRecordStatusFromCloudflareSslStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-record-status-from-cloudflare-ssl-status.util';
import { type CustomHostnameDriver } from 'src/engine/core-modules/custom-hostname/drivers/types/custom-hostname-driver.type';
import {
  CustomHostnameException,
  CustomHostnameExceptionCode,
} from 'src/engine/core-modules/custom-hostname/exceptions/custom-hostname.exception';
import { type CustomHostnameIdInput } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-id-input.type';
import { type CustomHostnameInput } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-input.type';
import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';

export class CloudflareCustomHostnameDriver implements CustomHostnameDriver {
  private readonly cloudflareClient: Cloudflare;
  private readonly dcvDelegationIdByZoneId = new Map<string, string>();

  constructor(private readonly options: CloudflareCustomHostnameDriverOptions) {
    this.cloudflareClient = new Cloudflare({ apiToken: options.apiKey });
  }

  async findHostnames({
    hostname,
    isPublicDomain,
  }: CustomHostnameInput): Promise<CustomHostname[]> {
    const zoneId = this.getZoneId(isPublicDomain);

    const { result } = await this.cloudflareClient.customHostnames.list({
      zone_id: zoneId,
      hostname,
    });

    if (!isNonEmptyArray(result)) {
      return [];
    }

    const dcvDelegationId = await this.getDcvDelegationId(zoneId);

    return result.map((customHostname) => ({
      id: customHostname.id,
      hostname: customHostname.hostname,
      certificateCnameRecord: getCloudflareCertificateCnameRecord({
        hostname: customHostname.hostname,
        ssl: customHostname.ssl,
        dcvDelegationId,
      }),
      recordStatuses: {
        redirection: getRecordStatusFromCloudflareHostnameStatus(
          customHostname.status,
        ),
        ssl: getRecordStatusFromCloudflareSslStatus(customHostname.ssl?.status),
      },
    }));
  }

  async createHostname({
    hostname,
    isPublicDomain,
  }: CustomHostnameInput): Promise<Pick<CustomHostname, 'id'>> {
    try {
      // A retry after a lost reply would conflict with the hostname we just created.
      const { id } = await this.cloudflareClient.customHostnames.create(
        {
          zone_id: this.getZoneId(isPublicDomain),
          hostname,
          ssl: CLOUDFLARE_SSL_PARAMS,
        },
        { maxRetries: 0 },
      );

      return { id };
    } catch (error) {
      if (error instanceof Cloudflare.ConflictError) {
        throw new CustomHostnameException(
          'Hostname already registered',
          CustomHostnameExceptionCode.HOSTNAME_ALREADY_REGISTERED,
          { userFriendlyMessage: msg`Domain is already registered` },
        );
      }

      throw error;
    }
  }

  async restartHostnameValidation({
    hostnameId,
    isPublicDomain,
  }: CustomHostnameIdInput): Promise<void> {
    try {
      await this.cloudflareClient.customHostnames.edit(hostnameId, {
        zone_id: this.getZoneId(isPublicDomain),
        ssl: CLOUDFLARE_SSL_PARAMS,
      });
    } catch (error) {
      if (error instanceof Cloudflare.NotFoundError) {
        throw new CustomHostnameException(
          'Hostname not registered',
          CustomHostnameExceptionCode.HOSTNAME_NOT_REGISTERED,
          { userFriendlyMessage: msg`Domain is not registered` },
        );
      }

      throw error;
    }
  }

  async deleteHostname({
    hostnameId,
    isPublicDomain,
  }: CustomHostnameIdInput): Promise<void> {
    try {
      await this.cloudflareClient.customHostnames.delete(hostnameId, {
        zone_id: this.getZoneId(isPublicDomain),
      });
    } catch (error) {
      if (error instanceof Cloudflare.NotFoundError) {
        return;
      }

      throw error;
    }
  }

  private async getDcvDelegationId(zoneId: string): Promise<string> {
    const cachedDcvDelegationId = this.dcvDelegationIdByZoneId.get(zoneId);

    if (isDefined(cachedDcvDelegationId)) {
      return cachedDcvDelegationId;
    }

    const { uuid } = await this.cloudflareClient.dcvDelegation.get({
      zone_id: zoneId,
    });

    assertIsDefinedOrThrow(uuid);

    this.dcvDelegationIdByZoneId.set(zoneId, uuid);

    return uuid;
  }

  private getZoneId(isPublicDomain?: boolean): string {
    return isPublicDomain
      ? this.options.publicDomainZoneId
      : this.options.zoneId;
  }
}
