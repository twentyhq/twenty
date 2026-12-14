import { Logger } from '@nestjs/common';

import { resolveCname } from 'node:dns/promises';

import { type VerificationRecord } from 'src/engine/core-modules/emailing-domain/drivers/types/verifications-record.type';
import { isMissingDnsRecordError } from 'src/engine/core-modules/emailing-domain/utils/is-missing-dns-record-error.util';

export const areCnameRecordsPublished = async (
  cnameRecords: VerificationRecord[],
): Promise<boolean> => {
  const logger = new Logger(areCnameRecordsPublished.name);

  for (const cnameRecord of cnameRecords) {
    try {
      const cnameTargets = await resolveCname(cnameRecord.key);

      const isPublished = cnameTargets.some(
        (cnameTarget) =>
          cnameTarget.toLowerCase() === cnameRecord.value.toLowerCase(),
      );

      if (!isPublished) {
        return false;
      }
    } catch (error) {
      if (!isMissingDnsRecordError(error)) {
        logger.warn(
          `Could not resolve the CNAME record of ${cnameRecord.key}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }

      return false;
    }
  }

  return true;
};
