import { fetchPdlEnrich } from 'src/logic-functions/utils/fetch-pdl-enrich';
import { type PdlEnrichResult } from 'src/types/pdl-enrich-result';
import { type PdlIpData } from 'src/types/pdl-ip-data';
import { type PdlIpEnrichParams } from 'src/types/pdl-ip-enrich-params';
import { pruneUndefined } from 'src/utils/prune-undefined';

export const enrichIp = ({
  ip,
  minConfidence,
}: PdlIpEnrichParams): Promise<PdlEnrichResult<PdlIpData>> => {
  const queryString = new URLSearchParams(
    pruneUndefined({ ip, min_confidence: minConfidence }),
  ).toString();

  return fetchPdlEnrich<PdlIpData>({
    path: `/ip/enrich?${queryString}`,
    method: 'GET',
  });
};
