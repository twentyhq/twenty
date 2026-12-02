import { isNull, isUndefined } from '@sniptt/guards';
import {
  buildCurrentRoleConditionalEvaluationNode,
  buildDeviceConditionalEvaluationNode,
  type ConditionalEvaluationDevice,
  type ConditionalEvaluationNode,
  joinConditionalEvaluationNodes,
} from 'twenty-shared/conditional-evaluation';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { type PageLayoutWidgetVisibilitySource } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-visibility.type';

const LEGACY_VISIBILITY_RESET = {
  conditionalAvailabilityExpression: null,
  conditionalDisplay: null,
};

const buildRoleConditionOrThrow = (
  roleLabels: string[],
  flatRoleMaps: FlatRoleMaps,
) => {
  const assignableFlatRoles = Object.values(
    flatRoleMaps.byUniversalIdentifier,
  ).filter(
    (flatRole): flatRole is FlatRole =>
      isDefined(flatRole) && flatRole.canBeAssignedToUsers,
  );

  const nodes = [...new Set(roleLabels)].map((roleLabel) => {
    const flatRole = assignableFlatRoles.find(
      (assignableFlatRole) => assignableFlatRole.label === roleLabel,
    );

    if (!isDefined(flatRole)) {
      throw new PageLayoutWidgetException(
        `Role "${roleLabel}" not found or not assignable to members. Roles: ${assignableFlatRoles.map((assignableFlatRole) => assignableFlatRole.label).join(', ')}.`,
        PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
      );
    }

    return buildCurrentRoleConditionalEvaluationNode(
      flatRole.universalIdentifier,
    );
  });

  return joinConditionalEvaluationNodes({ logicalOperator: 'OR', nodes });
};

export const computePageLayoutWidgetVisibilityUpdateOrThrow = ({
  visibility,
  isWidgetConditionalAvailabilityEnabled,
  flatRoleMaps,
}: {
  visibility:
    | { device?: ConditionalEvaluationDevice; roles?: string[] }
    | null
    | undefined;
  isWidgetConditionalAvailabilityEnabled: boolean;
  flatRoleMaps: FlatRoleMaps;
}): Partial<PageLayoutWidgetVisibilitySource> => {
  if (isUndefined(visibility)) {
    return {};
  }

  if (isNull(visibility)) {
    return { conditionalAvailability: null, ...LEGACY_VISIBILITY_RESET };
  }

  const roleLabels = visibility.roles ?? [];

  if (!isDefined(visibility.device) && !isNonEmptyArray(roleLabels)) {
    throw new PageLayoutWidgetException(
      'visibility needs device or roles; use null to show the widget to everyone.',
      PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
    );
  }

  const conditions: ConditionalEvaluationNode[] = [];

  if (isNonEmptyArray(roleLabels)) {
    if (!isWidgetConditionalAvailabilityEnabled) {
      throw new PageLayoutWidgetException(
        'Role-based visibility is not enabled in this workspace; only device is available.',
        PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
      );
    }

    conditions.push(buildRoleConditionOrThrow(roleLabels, flatRoleMaps));
  }

  if (isDefined(visibility.device)) {
    conditions.push(buildDeviceConditionalEvaluationNode(visibility.device));
  }

  return {
    conditionalAvailability: joinConditionalEvaluationNodes({
      logicalOperator: 'AND',
      nodes: conditions,
    }),
    ...LEGACY_VISIBILITY_RESET,
  };
};
