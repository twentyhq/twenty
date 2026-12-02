import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { canWidgetReferenceView } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/can-widget-reference-view.util';
import { getViewUniversalIdentifierFromWidgetUniversalConfiguration } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/get-view-universal-identifier-from-widget-universal-configuration.util';
import { PageLayoutWidgetExceptionCode } from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validatePageLayoutWidgetViewReference = ({
  universalConfiguration,
  flatViewMaps,
  authContext,
}: {
  universalConfiguration: unknown;
  flatViewMaps: AllUniversalFlatEntityMaps['flatViewMaps'];
  authContext: WorkspaceAuthContext | undefined;
}): FlatEntityValidationError[] => {
  const viewUniversalIdentifier =
    getViewUniversalIdentifierFromWidgetUniversalConfiguration(
      universalConfiguration,
    );

  if (!isDefined(viewUniversalIdentifier)) {
    return [];
  }

  const view = findFlatEntityByUniversalIdentifier({
    universalIdentifier: viewUniversalIdentifier,
    flatEntityMaps: flatViewMaps,
  });

  if (!isDefined(view) || canWidgetReferenceView(view)) {
    return [];
  }

  if (
    !isPrivatableEntityVisibleToCaller({
      privatableEntity: {
        isPrivate: true,
        createdByUserWorkspaceId: view.createdByUserWorkspaceId,
      },
      authContext,
    })
  ) {
    return [
      {
        code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        message: t`View not found`,
        userFriendlyMessage: msg`View not found`,
      },
    ];
  }

  return [
    {
      code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
      message: t`A widget can only use a view shared with the workspace`,
      userFriendlyMessage: msg`A widget can only use a view shared with the workspace`,
    },
  ];
};
