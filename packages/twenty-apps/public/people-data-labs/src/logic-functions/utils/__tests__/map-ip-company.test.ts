import { describe, expect, it } from 'vitest';

import { mapIpCompany } from 'src/logic-functions/utils/map-ip-company';

describe('mapIpCompany', () => {
  it('maps the PDL company to camelCase fields with a flat location', () => {
    expect(
      mapIpCompany({
        confidence: 'very high',
        id: 'pdl-1',
        name: 'acme corp',
        display_name: 'Acme Corp',
        website: 'acme.com',
        industry: 'computer software',
        size: '51-200',
        employee_count: 116,
        inferred_revenue: '$10m-$25m',
        tags: ['saas', 'crm'],
        location: { locality: 'san francisco', region: 'california', country: 'united states' },
      }),
    ).toEqual({
      pdlId: 'pdl-1',
      name: 'Acme Corp',
      website: 'acme.com',
      confidence: 'very high',
      industry: 'computer software',
      size: '51-200',
      employeeCount: 116,
      inferredRevenue: '$10m-$25m',
      locality: 'san francisco',
      region: 'california',
      country: 'united states',
      tags: ['saas', 'crm'],
    });
  });

  it('falls back to the lowercase name and leaves null fields out', () => {
    const company = mapIpCompany({
      name: 'acme corp',
      display_name: null,
      website: null,
      location: null,
      tags: null,
    });

    expect(company.name).toBe('acme corp');
    expect(company.website).toBeUndefined();
    expect(company.country).toBeUndefined();
    expect(company.tags).toBeUndefined();
  });
});
