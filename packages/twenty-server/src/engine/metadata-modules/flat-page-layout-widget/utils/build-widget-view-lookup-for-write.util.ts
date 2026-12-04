import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { getWidgetViewUniversalIdentifier } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/get-widget-view-universal-identifier.util';
import { type FlatViewMaps } from 'src/engine/metadata-modules/flat-view/types/flat-view-maps.type';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { getEffectiveViewIsPrivate } from 'src/engine/metadata-modules/view/utils/get-effective-view-is-private.util';
import { isViewVisibleToCaller } from 'src/engine/metadata-modules/view/utils/is-view-visible-to-caller.util';

export const buildWidgetViewLookupForWrite =
  ({
    flatViewMaps,
    previousConfiguration,
  }: {
    flatViewMaps: FlatViewMaps;
    previousConfiguration?: FlatPageLayoutWidget['universalConfiguration'];
  }) =>
  (viewId: string): string | undefined => {
    const view = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: viewId,
      flatEntityMaps: flatViewMaps,
    });

    if (
      !isDefined(view) ||
      view.universalIdentifier ===
        getWidgetViewUniversalIdentifier(previousConfiguration) ||
      !getEffectiveViewIsPrivate(view)
    ) {
      return view?.universalIdentifier;
    }

    if (isViewVisibleToCaller({ view })) {
      throw new PageLayoutWidgetException(
        t`A widget can only use a view shared with the workspace`,
        PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        {
          userFriendlyMessage: msg`A widget can only use a view shared with the workspace`,
        },
      );
    }

    return undefined;
  };
