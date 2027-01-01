import { describe, expect, it } from 'vitest';

import { buildTwentyCallTargets } from 'src/logic-functions/utils/build-twenty-call-targets.util';

describe('buildTwentyCallTargets', () => {
  it('should give each target one record and its own id', () => {
    const targets = buildTwentyCallTargets({
      callId: 'call-1',
      person: { id: 'person-1', companyId: 'company-1' },
      opportunityIds: ['opportunity-1'],
    });
    const sharedFields = {
      id: expect.any(String),
      callId: 'call-1',
      targetPersonId: null,
      targetCompanyId: null,
      targetOpportunityId: null,
      isAutomaticallyAssigned: true,
      isManuallyAssigned: false,
    };

    expect(targets).toEqual([
      { ...sharedFields, targetPersonId: 'person-1' },
      { ...sharedFields, targetCompanyId: 'company-1' },
      { ...sharedFields, targetOpportunityId: 'opportunity-1' },
    ]);
    expect(new Set(targets.map(({ id }) => id)).size).toBe(3);
  });

  it('should only target a person without a company or opportunities', () => {
    expect(
      buildTwentyCallTargets({
        callId: 'call-1',
        person: { id: 'person-1', companyId: null },
        opportunityIds: [],
      }),
    ).toMatchObject([{ targetPersonId: 'person-1' }]);
  });
});
