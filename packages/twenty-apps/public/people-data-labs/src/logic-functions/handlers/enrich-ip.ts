import { isIP } from 'node:net';

import { isNonEmptyString, isString } from '@sniptt/guards';

import { MATCH_PRICE_DOLLARS } from 'src/constants/match-price-dollars';
import { PDL_ACCESS_ERROR_MESSAGE } from 'src/constants/pdl-access-error-message';
import { PDL_IP_CONFIDENCE_VALUES } from 'src/constants/pdl-ip-confidence-values';
import { PdlConfigError } from 'src/logic-functions/errors/pdl-config-error';
import { ENRICHMENT_FAILED_MESSAGE } from 'src/logic-functions/utils/build-error-result';
import { chargeMatchedEnrichments } from 'src/logic-functions/utils/charge-matched-enrichments';
import { enrichIp } from 'src/logic-functions/utils/enrich-ip';
import { mapIpCompany } from 'src/logic-functions/utils/map-ip-company';
import { toPdlOutcomeErrorMessage } from 'src/logic-functions/utils/to-pdl-outcome-error-message';
import { type EnrichIpInput } from 'src/types/enrich-ip-input';
import { type EnrichIpResult } from 'src/types/enrich-ip-result';
import { type PdlEnrichResult } from 'src/types/pdl-enrich-result';
import { type PdlIpConfidence } from 'src/types/pdl-ip-confidence';
import { type PdlIpData } from 'src/types/pdl-ip-data';
import { isDefined } from 'src/utils/is-defined';
import { toErrorMessage } from 'src/utils/to-error-message';

const INVALID_IP_MESSAGE = 'A valid IPv4 or IPv6 address is required.';
const INVALID_MIN_CONFIDENCE_MESSAGE = `Minimum confidence must be one of: ${PDL_IP_CONFIDENCE_VALUES.join(', ')}.`;
const NOT_FOUND_MESSAGE =
  'People Data Labs found no company for this IP address.';
const NOT_ENRICHABLE_MESSAGE =
  'People Data Labs cannot enrich this IP address (hosting provider, proxy, Tor, relay or service).';

const isPdlIpConfidence = (value: unknown): value is PdlIpConfidence =>
  PDL_IP_CONFIDENCE_VALUES.some((confidence) => confidence === value);

const buildIpErrorResult = ({
  ip,
  error,
}: {
  ip: string;
  error: string;
}): EnrichIpResult => ({
  success: false,
  ip,
  status: 'ERROR',
  message: ENRICHMENT_FAILED_MESSAGE,
  error,
});

export const enrichIpCore = async ({
  input,
}: {
  input: EnrichIpInput;
}): Promise<EnrichIpResult> => {
  const ip = isString(input.ip) ? input.ip.trim() : '';

  if (isIP(ip) === 0) {
    return buildIpErrorResult({ ip, error: INVALID_IP_MESSAGE });
  }

  const isMinConfidenceSet = isString(input.minConfidence)
    ? isNonEmptyString(input.minConfidence)
    : isDefined(input.minConfidence);

  if (isMinConfidenceSet && !isPdlIpConfidence(input.minConfidence)) {
    return buildIpErrorResult({ ip, error: INVALID_MIN_CONFIDENCE_MESSAGE });
  }

  const minConfidence = isPdlIpConfidence(input.minConfidence)
    ? input.minConfidence
    : undefined;

  let enrichmentOutcome: PdlEnrichResult<PdlIpData>;
  try {
    enrichmentOutcome = await enrichIp({ ip, minConfidence });
  } catch (enrichIpError) {
    return buildIpErrorResult({
      ip,
      error:
        enrichIpError instanceof PdlConfigError
          ? PDL_ACCESS_ERROR_MESSAGE
          : toErrorMessage(enrichIpError),
    });
  }

  if (enrichmentOutcome.outcome === 'error') {
    // The inputs are validated above, so a 400 is PDL declining the IP itself.
    if (enrichmentOutcome.httpStatus === 400) {
      return {
        success: true,
        ip,
        status: 'SKIPPED',
        message: NOT_ENRICHABLE_MESSAGE,
      };
    }

    return buildIpErrorResult({
      ip,
      error: toPdlOutcomeErrorMessage(enrichmentOutcome),
    });
  }

  const pdlCompany =
    enrichmentOutcome.outcome === 'matched'
      ? enrichmentOutcome.data.company
      : undefined;

  if (!isDefined(pdlCompany)) {
    return {
      success: true,
      ip,
      status: 'NOT_FOUND',
      message: NOT_FOUND_MESSAGE,
    };
  }

  await chargeMatchedEnrichments({
    matchedCount: 1,
    pricePerMatchDollars: MATCH_PRICE_DOLLARS.ip,
    resourceContext: 'pdl/ip',
  });

  const company = mapIpCompany(pdlCompany);

  return {
    success: true,
    ip,
    status: 'MATCHED',
    company,
    message: isDefined(company.name)
      ? `Matched ${company.name} with People Data Labs.`
      : 'Matched a company with People Data Labs.',
  };
};
