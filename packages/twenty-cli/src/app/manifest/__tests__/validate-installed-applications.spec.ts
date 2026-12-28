import { describe, expect, it } from 'vitest';

import { validateInstalledApplications } from '@/app/manifest/utils/validate-installed-applications';

const BILLING_ID = 'e7b1c2d3-0001-4000-a000-000000000001';
const CALLS_ID = 'e7b1c2d3-0002-4000-a000-000000000002';

describe('validateInstalledApplications', () => {
  it('accepts distinct applications', () => {
    expect(
      validateInstalledApplications([
        { universalIdentifier: BILLING_ID },
        { universalIdentifier: CALLS_ID },
      ]),
    ).toEqual([]);
  });

  it('refuses an application declared twice, whatever the case', () => {
    expect(
      validateInstalledApplications([
        { universalIdentifier: BILLING_ID },
        { universalIdentifier: BILLING_ID.toUpperCase() },
      ]),
    ).toEqual([
      `Application ${BILLING_ID} is declared more than once with defineInstalledApplication`,
    ]);
  });
});
