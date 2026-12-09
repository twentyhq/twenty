import { type PdlIpConfidence } from 'src/types/pdl-ip-confidence';

export type PdlIpEnrichParams = {
  ip: string;
  minConfidence?: PdlIpConfidence;
};
