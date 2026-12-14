import { toNumber } from 'src/logic-functions/utils/to-number';
import { toStringArray } from 'src/logic-functions/utils/to-string-array';
import { toText } from 'src/logic-functions/utils/to-text';
import { type IpCompany } from 'src/types/ip-company';
import { type PdlIpData } from 'src/types/pdl-ip-data';

export const mapIpCompany = (
  company: NonNullable<PdlIpData['company']>,
): IpCompany => ({
  pdlId: toText(company.id),
  name: toText(company.display_name) ?? toText(company.name),
  website: toText(company.website),
  confidence: toText(company.confidence),
  industry: toText(company.industry),
  size: toText(company.size),
  employeeCount: toNumber(company.employee_count),
  inferredRevenue: toText(company.inferred_revenue),
  locality: toText(company.location?.locality),
  region: toText(company.location?.region),
  country: toText(company.location?.country),
  tags: toStringArray(company.tags),
});
