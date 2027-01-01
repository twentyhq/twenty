import {
  type ConditionalEvaluationNode,
  evaluateConditionalEvaluationNode,
  listConditionalEvaluationNodes,
} from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

import { getConditionalAvailabilityFilterVariablePath } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariablePath';
import { type RoleVisibilityOtherTest } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityOtherTest';
import { type RoleVisibilityRule } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityRule';
import { getRoleVisibilityOtherTest } from '@/settings/roles/role-permissions/visibility/utils/getRoleVisibilityOtherTest';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

const isRoleIdentityVariable = (node: ConditionalEvaluationNode) =>
  node.type === 'VARIABLE' &&
  node.path ===
    getConditionalAvailabilityFilterVariablePath({ variable: 'currentRole' });

const isLiteralOf = ({
  node,
  value,
}: {
  node: ConditionalEvaluationNode;
  value: string;
}) => node.type === 'LITERAL' && node.value === value;

const doesNodeNameRole = ({
  node,
  roleUniversalIdentifier,
}: {
  node: ConditionalEvaluationNode;
  roleUniversalIdentifier: string;
}) =>
  node.type === 'COMPARISON' &&
  ((isRoleIdentityVariable(node.left) &&
    isLiteralOf({ node: node.right, value: roleUniversalIdentifier })) ||
    (isRoleIdentityVariable(node.right) &&
      isLiteralOf({ node: node.left, value: roleUniversalIdentifier })));

export const getRoleVisibilityRule = ({
  conditionalAvailability,
  roleUniversalIdentifier,
  allRoleUniversalIdentifiers,
}: {
  conditionalAvailability: ConditionalEvaluationNode | null | undefined;
  roleUniversalIdentifier: string;
  allRoleUniversalIdentifiers: string[];
}): RoleVisibilityRule | null => {
  if (!isDefined(conditionalAvailability)) {
    return null;
  }

  const nodes = listConditionalEvaluationNodes({
    node: conditionalAvailability,
  });

  if (
    !nodes.some((node) => doesNodeNameRole({ node, roleUniversalIdentifier }))
  ) {
    return null;
  }

  const otherTests = nodes
    .map(getRoleVisibilityOtherTest)
    .filter(isDefined)
    .reduce<RoleVisibilityOtherTest[]>(
      (uniqueOtherTests, otherTest) =>
        uniqueOtherTests.some((uniqueOtherTest) =>
          isDeeplyEqual(uniqueOtherTest, otherTest),
        )
          ? uniqueOtherTests
          : [...uniqueOtherTests, otherTest],
      [],
    );

  if (otherTests.length > 0) {
    return { type: 'dependsOnRoleAndOtherTests', otherTests };
  }

  const isShownToRole = (universalIdentifier: string) =>
    evaluateConditionalEvaluationNode({
      node: conditionalAvailability,
      context: { currentRole: { universalIdentifier } },
    });

  if (!isShownToRole(roleUniversalIdentifier)) {
    return { type: 'hiddenFromRole' };
  }

  const otherRoleUniversalIdentifiers = allRoleUniversalIdentifiers.filter(
    (universalIdentifier) => universalIdentifier !== roleUniversalIdentifier,
  );
  const otherRoleUniversalIdentifiersShownTo =
    otherRoleUniversalIdentifiers.filter(isShownToRole);

  if (otherRoleUniversalIdentifiersShownTo.length === 0) {
    return { type: 'shownOnlyToRole' };
  }

  if (
    otherRoleUniversalIdentifiersShownTo.length ===
    otherRoleUniversalIdentifiers.length
  ) {
    return null;
  }

  return {
    type: 'shownToRoleAndOtherRoles',
    otherRoleUniversalIdentifiers: otherRoleUniversalIdentifiersShownTo,
  };
};
