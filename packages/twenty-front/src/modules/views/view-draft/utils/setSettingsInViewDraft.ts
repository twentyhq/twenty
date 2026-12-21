import { isDefined, isViewCompactByDefault } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { buildDraftViewGroupsForFieldMetadataItem } from '@/page-layout/widgets/record-table/utils/buildDraftViewGroupsForFieldMetadataItem';
import { type View } from '@/views/types/View';
import {
  type ViewDisplaySettings,
  type ViewDraft,
} from '@/views/view-draft/types/ViewDraft';
import { getChangedViewDisplaySettings } from '@/views/view-draft/utils/getChangedViewDisplaySettings';

export const setSettingsInViewDraft = ({
  view,
  viewDraft,
  settings,
  fieldMetadataItems,
}: {
  view: View;
  viewDraft: ViewDraft;
  settings: Partial<ViewDisplaySettings>;
  fieldMetadataItems: FieldMetadataItem[];
}): ViewDraft => {
  const previousType = viewDraft.settings.type ?? view.type;

  // The server applies the same default when the layout type changes
  const isCompactFromType =
    isDefined(settings.type) &&
    isViewCompactByDefault(settings.type) !==
      isViewCompactByDefault(previousType)
      ? { isCompact: isViewCompactByDefault(settings.type) }
      : {};

  const nextViewDraft = {
    ...viewDraft,
    settings: getChangedViewDisplaySettings({
      view,
      settings: { ...viewDraft.settings, ...isCompactFromType, ...settings },
    }),
  };

  if (settings.mainGroupByFieldMetadataId === undefined) {
    return nextViewDraft;
  }

  const previousGroupByFieldMetadataId =
    viewDraft.settings.mainGroupByFieldMetadataId !== undefined
      ? viewDraft.settings.mainGroupByFieldMetadataId
      : view.mainGroupByFieldMetadataId;

  if (
    (previousGroupByFieldMetadataId ?? null) ===
    settings.mainGroupByFieldMetadataId
  ) {
    return nextViewDraft;
  }

  const isBackToSavedGroupBy =
    settings.mainGroupByFieldMetadataId ===
    (view.mainGroupByFieldMetadataId ?? null);

  const groupByFieldMetadataItem = fieldMetadataItems.find(
    (fieldMetadataItem) =>
      fieldMetadataItem.id === settings.mainGroupByFieldMetadataId,
  );

  return {
    ...nextViewDraft,
    viewGroups:
      isBackToSavedGroupBy || !isDefined(groupByFieldMetadataItem)
        ? []
        : buildDraftViewGroupsForFieldMetadataItem({
            viewId: view.id,
            fieldMetadataItem: groupByFieldMetadataItem,
          }),
  };
};
