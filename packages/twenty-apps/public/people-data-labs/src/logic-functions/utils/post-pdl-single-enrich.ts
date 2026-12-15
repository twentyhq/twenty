import { isNumber } from '@sniptt/guards';

import { fetchPdlEnrich } from 'src/logic-functions/utils/fetch-pdl-enrich';
import { type PdlEnrichResult } from 'src/types/pdl-enrich-result';

export const postPdlSingleEnrich = <TData>({
  path,
  params,
}: {
  path: string;
  params: Record<string, unknown>;
}): Promise<PdlEnrichResult<TData>> =>
  fetchPdlEnrich<TData>({
    path,
    method: 'POST',
    body: JSON.stringify(params),
    requestedMinLikelihood: isNumber(params.min_likelihood)
      ? params.min_likelihood
      : undefined,
  });
