import { getRuleWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRuleWithOperations';

const RULE = {
  universalIdentifier: 'rule',
  canReadRecords: true,
  canCreateRecords: false,
  canUpdateRecords: true,
  canSoftDeleteRecords: false,
  canDestroyRecords: false,
};

describe('getRuleWithOperations', () => {
  it('should keep the create grant while edit does not change', () => {
    expect(
      getRuleWithOperations({
        rule: RULE,
        operations: [
          'canReadObjectRecords',
          'canUpdateObjectRecords',
          'canSoftDeleteObjectRecords',
        ],
      }),
    ).toEqual({ ...RULE, canSoftDeleteRecords: true });
  });

  it('should follow edit when edit changes', () => {
    expect(
      getRuleWithOperations({
        rule: { ...RULE, canCreateRecords: true },
        operations: ['canReadObjectRecords'],
      }),
    ).toEqual({ ...RULE, canCreateRecords: false, canUpdateRecords: false });
  });
});
