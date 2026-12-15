import { type EnrichStatus } from 'src/types/enrich-status';
import { type IpCompany } from 'src/types/ip-company';

export type EnrichIpResult = {
  success: boolean;
  ip: string;
  status: EnrichStatus;
  company?: IpCompany;
  message: string;
  error?: string;
};
