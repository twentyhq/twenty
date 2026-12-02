import { isString } from '@sniptt/guards';
import isEqual from 'lodash.isequal';
import {
  buildCurrentRoleConditionalEvaluationNode,
  buildDeviceConditionalEvaluationNode,
  CONDITIONAL_EVALUATION_DEVICES,
  type ConditionalEvaluationDevice,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type PageLayoutWidgetVisibility } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-visibility.type';
import { type PageLayoutWidgetVisibilitySource } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-visibility-source.type';

const getDevice = (
  node: ConditionalEvaluationNode,
): ConditionalEvaluationDevice | undefined =>
  CONDITIONAL_EVALUATION_DEVICES.find((device) =>
    isEqual(node, buildDeviceConditionalEvaluationNode(device)),
  );

const getRoleLabel = ({
  node,
  flatRoleMaps,
}: {
  node: ConditionalEvaluationNode;
  flatRoleMaps: FlatEntityMaps<FlatRole>;
}): string | undefined => {
  if (
    node.type !== 'COMPARISON' ||
    node.right.type !== 'LITERAL' ||
    !isString(node.right.value) ||
    !isEqual(node, buildCurrentRoleConditionalEvaluationNode(node.right.value))
  ) {
    return undefined;
  }

  const flatRole = findFlatEntityByUniversalIdentifier({
    flatEntityMaps: flatRoleMaps,
    universalIdentifier: node.right.value,
  });

  return flatRole?.canBeAssignedToUsers ? flatRole.label : undefined;
};

const getRoleLabels = ({
  node,
  flatRoleMaps,
}: {
  node: ConditionalEvaluationNode;
  flatRoleMaps: FlatEntityMaps<FlatRole>;
}): string[] | undefined => {
  const roleNodes =
    node.type === 'GROUP' && node.logicalOperator === 'OR'
      ? node.children
      : [node];

  const roleLabels = roleNodes
    .map((roleNode) => getRoleLabel({ node: roleNode, flatRoleMaps }))
    .filter(isDefined);

  return isNonEmptyArray(roleNodes) && roleLabels.length === roleNodes.length
    ? roleLabels
    : undefined;
};

const getConditions = ({
  node,
  flatRoleMaps,
}: {
  node: ConditionalEvaluationNode;
  flatRoleMaps: FlatEntityMaps<FlatRole>;
}): { device: ConditionalEvaluationDevice | null; roles: string[] } | null => {
  const device = getDevice(node);

  if (isDefined(device)) {
    return { device, roles: [] };
  }

  const roles = getRoleLabels({ node, flatRoleMaps });

  if (isDefined(roles)) {
    return { device: null, roles };
  }

  if (
    node.type !== 'GROUP' ||
    node.logicalOperator !== 'AND' ||
    node.children.length !== 2
  ) {
    return null;
  }

  const deviceChild = node.children.find((child) =>
    isDefined(getDevice(child)),
  );
  const roleChild = node.children.find((child) => child !== deviceChild);
  const childDevice = isDefined(deviceChild)
    ? getDevice(deviceChild)
    : undefined;
  const childRoles = isDefined(roleChild)
    ? getRoleLabels({ node: roleChild, flatRoleMaps })
    : undefined;

  return isDefined(childDevice) && isDefined(childRoles)
    ? { device: childDevice, roles: childRoles }
    : null;
};

export const getPageLayoutWidgetVisibility = ({
  flatWidget,
  flatRoleMaps,
  isWidgetConditionalAvailabilityEnabled,
}: {
  flatWidget: PageLayoutWidgetVisibilitySource;
  flatRoleMaps: FlatEntityMaps<FlatRole>;
  isWidgetConditionalAvailabilityEnabled: boolean;
}): PageLayoutWidgetVisibility => {
  const {
    conditionalAvailability,
    conditionalAvailabilityExpression,
    conditionalDisplay,
  } = flatWidget;

  if (
    !isWidgetConditionalAvailabilityEnabled &&
    (isDefined(conditionalAvailabilityExpression) ||
      isDefined(conditionalDisplay))
  ) {
    return {
      mode: 'LEGACY',
      conditionalAvailabilityExpression,
      conditionalDisplay,
    };
  }

  if (!isDefined(conditionalAvailability)) {
    return { mode: 'EVERYONE' };
  }

  const conditions = getConditions({
    node: conditionalAvailability,
    flatRoleMaps,
  });

  return isDefined(conditions)
    ? { mode: 'CONDITIONS', ...conditions }
    : { mode: 'CUSTOM', conditionalAvailability };
};
