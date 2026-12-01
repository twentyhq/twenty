import { isDefined } from 'twenty-shared/utils';

import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { RECORD_TABLE_WIDGET_VIEW_TYPES } from 'src/engine/metadata-modules/view/constants/record-table-widget-view-types.constant';

export const isUsableWidgetFlatView = (
  storedFlatView: FlatView | undefined,
): storedFlatView is FlatView => {
  if (!isDefined(storedFlatView)) {
    return false;
  }

  const flatView = resolveEffectiveFlatEntity({
    metadataName: 'view',
    flatEntity: storedFlatView,
  });

  return (
    flatView.isActive !== false &&
    RECORD_TABLE_WIDGET_VIEW_TYPES.includes(flatView.type)
  );
};
