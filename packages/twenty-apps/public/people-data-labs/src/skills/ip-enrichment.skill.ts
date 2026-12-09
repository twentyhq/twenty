import { defineSkill } from 'twenty-sdk/define';

import { PDL_SKILL_UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers';

export default defineSkill({
  universalIdentifier: PDL_SKILL_UNIVERSAL_IDENTIFIERS.ipEnrichment,
  name: 'pdl-ip-enrichment',
  label: 'IP enrichment',
  description:
    'Knows how to identify the company behind an IP address with People Data Labs.',
  icon: 'IconWorld',
  content: [
    'You identify the company behind an IP address, for example a website visitor.',
    '',
    'Call the `app_enrich_ip` tool with:',
    '- `ip`: the IPv4 or IPv6 address to identify.',
    '- `minConfidence` (optional): `very high`, `high`, `moderate`, `low` or `very low`. Use it when the user only wants reliable matches.',
    '',
    'Guidelines:',
    '- Each match is billed in Twenty credits; not found and skipped lookups are free. Never look up the same IP twice, and ask before looking up more than a few addresses.',
    '- On `MATCHED`, report the company name, website, industry, size and confidence. The result identifies an organization, never a person.',
    '- Then search Companies by the returned `website` domain. If one exists, point to it; otherwise offer to create it. Offer `app_enrich_company` to fill in its profile.',
    '- On `NOT_FOUND` or `SKIPPED`, say the IP could not be tied to a company: residential, mobile, VPN and hosting addresses usually cannot. Never guess a company.',
  ].join('\n'),
});
