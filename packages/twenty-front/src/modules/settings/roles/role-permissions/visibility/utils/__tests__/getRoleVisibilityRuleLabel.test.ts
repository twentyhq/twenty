import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { getRoleVisibilityRuleLabel } from '@/settings/roles/role-permissions/visibility/utils/getRoleVisibilityRuleLabel';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const SALES_MANAGER = '20202020-0000-4000-8000-000000000002';

const getLabel = (
  rule: Parameters<typeof getRoleVisibilityRuleLabel>[0]['rule'],
) =>
  getRoleVisibilityRuleLabel({
    rule,
    roleLabelByUniversalIdentifier: new Map([[SALES_MANAGER, 'Sales manager']]),
    fieldLabelByUniversalIdentifier: new Map([['stage-field', 'Stage']]),
  });

describe('getRoleVisibilityRuleLabel', () => {
  beforeAll(() => {
    dynamicActivate(SOURCE_LOCALE);
  });

  it('describes each kind of rule', () => {
    expect(getLabel({ type: 'shownOnlyToRole' })).toBe(
      'Shown only to this role',
    );
    expect(getLabel({ type: 'hiddenFromRole' })).toBe('Hidden from this role');
    expect(
      getLabel({
        type: 'shownToRoleAndOtherRoles',
        otherRoleUniversalIdentifiers: [SALES_MANAGER],
      }),
    ).toBe('Shown to this role and Sales manager');
    expect(
      getLabel({
        type: 'dependsOnRoleAndOtherTests',
        otherTests: [
          { type: 'recordField', fieldUniversalIdentifier: 'stage-field' },
          { type: 'device' },
        ],
      }),
    ).toBe('Depends on this role and the Stage field and the device');
  });
});
