import { t } from '@lingui/core/macro';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type RoleVisibilityOtherTest } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityOtherTest';
import { type RoleVisibilityRule } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityRule';
import { formatDisplayList } from '~/utils/format/formatDisplayList';

const getOtherTestLabel = ({
  otherTest,
  fieldLabelByUniversalIdentifier,
}: {
  otherTest: RoleVisibilityOtherTest;
  fieldLabelByUniversalIdentifier: Map<string, string>;
}) => {
  switch (otherTest.type) {
    case 'device':
      return t`the device`;
    case 'workspaceMember':
      return t`the member`;
    case 'recordField': {
      const fieldLabel = fieldLabelByUniversalIdentifier.get(
        otherTest.fieldUniversalIdentifier,
      );

      return isDefined(fieldLabel) ? t`the ${fieldLabel} field` : t`a field`;
    }
    case 'other':
      return t`other conditions`;
    default:
      return assertUnreachable(otherTest);
  }
};

export const getRoleVisibilityRuleLabel = ({
  rule,
  roleLabelByUniversalIdentifier,
  fieldLabelByUniversalIdentifier,
}: {
  rule: RoleVisibilityRule;
  roleLabelByUniversalIdentifier: Map<string, string>;
  fieldLabelByUniversalIdentifier: Map<string, string>;
}): string => {
  switch (rule.type) {
    case 'shownOnlyToRole':
      return t`Shown only to this role`;
    case 'hiddenFromRole':
      return t`Hidden from this role`;
    case 'shownToRoleAndOtherRoles': {
      const otherRoles = formatDisplayList(
        rule.otherRoleUniversalIdentifiers
          .map((universalIdentifier) =>
            roleLabelByUniversalIdentifier.get(universalIdentifier),
          )
          .filter(isDefined),
      );

      return t`Shown to this role and ${otherRoles}`;
    }
    case 'dependsOnRoleAndOtherTests': {
      const otherTests = formatDisplayList(
        rule.otherTests.map((otherTest) =>
          getOtherTestLabel({ otherTest, fieldLabelByUniversalIdentifier }),
        ),
      );

      return t`Depends on this role and ${otherTests}`;
    }
    default:
      return assertUnreachable(rule);
  }
};
