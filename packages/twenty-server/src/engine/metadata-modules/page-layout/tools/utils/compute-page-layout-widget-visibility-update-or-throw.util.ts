import { isNull, isUndefined } from '@sniptt/guards';
import { type ConditionalEvaluationDevice } from 'twenty-shared/conditional-evaluation';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { buildPageLayoutWidgetConditionalAvailability } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-widget-conditional-availability.util';
import { resolveAssignableRoleUniversalIdentifiersOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-assignable-role-universal-identifiers-or-throw.util';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';

const LEGACY_VISIBILITY_RESET = {
  conditionalAvailabilityExpression: null,
  conditionalDisplay: null,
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
  flatRoleMaps: Pick<FlatEntityMaps<FlatRole>, 'byUniversalIdentifier'>;
}) => {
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

  if (isNonEmptyArray(roleLabels) && !isWidgetConditionalAvailabilityEnabled) {
    throw new PageLayoutWidgetException(
      'Role-based visibility is not enabled in this workspace; only device is available.',
      PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
    );
  }

  return {
    conditionalAvailability: buildPageLayoutWidgetConditionalAvailability({
      device: visibility.device,
      roleUniversalIdentifiers:
        resolveAssignableRoleUniversalIdentifiersOrThrow({
          roleLabels,
          flatRoleMaps,
        }),
    }),
    ...LEGACY_VISIBILITY_RESET,
  };
};
