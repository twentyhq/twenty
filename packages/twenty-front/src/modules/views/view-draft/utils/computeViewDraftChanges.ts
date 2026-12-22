import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type View } from '@/views/types/View';
import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';
import { computeViewFieldsToCreateAndUpdate } from '@/views/view-draft/utils/computeViewFieldsToCreateAndUpdate';
import { computeViewGroupsToCreateAndUpdate } from '@/views/view-draft/utils/computeViewGroupsToCreateAndUpdate';
import { findViewFieldMatchingDraftViewField } from '@/views/view-draft/utils/findViewFieldMatchingDraftViewField';
import { getChangedViewDisplaySettings } from '@/views/view-draft/utils/getChangedViewDisplaySettings';
import { type UpdateViewInput } from '~/generated-metadata/graphql';

export const computeViewDraftChanges = ({
  view,
  viewDraft,
}: {
  view: View;
  viewDraft: ViewDraft;
}) => {
  const { name, ...changedSettings } = getChangedViewDisplaySettings({
    view,
    settings: viewDraft.settings,
  });

  const trimmedName = name?.trim();

  const settingsToUpdate: UpdateViewInput = {
    ...changedSettings,
    ...(isNonEmptyString(trimmedName) &&
      trimmedName !== view.name && { name: trimmedName }),
    // Without it the server applies the default of the new layout type
    ...(isDefined(changedSettings.type) && {
      isCompact: viewDraft.settings.isCompact ?? view.isCompact,
    }),
  };

  const { viewFieldsToCreate, viewFieldsToUpdate } =
    computeViewFieldsToCreateAndUpdate({
      viewId: view.id,
      viewFieldsToSave: [
        ...view.viewFields
          .filter(({ id }) => id in viewDraft.viewFieldChangesById)
          .map((viewField) => ({
            ...viewField,
            ...viewDraft.viewFieldChangesById[viewField.id],
          })),
        ...viewDraft.createdViewFields.map((draftViewField) => ({
          ...draftViewField,
          id:
            findViewFieldMatchingDraftViewField({
              viewFields: view.viewFields,
              draftViewField,
            })?.id ?? draftViewField.id,
        })),
      ],
      currentViewFields: view.viewFields,
      shouldSendChangedPropertiesOnly: true,
    });

  const { viewGroupsToCreate, viewGroupsToUpdate } =
    computeViewGroupsToCreateAndUpdate({
      viewGroupsToSave: viewDraft.viewGroups,
      currentViewGroups: view.viewGroups,
    });

  const viewFieldIdsToDelete = viewDraft.removedViewFieldIds.filter(
    (viewFieldId) => view.viewFields.some(({ id }) => id === viewFieldId),
  );

  return {
    settingsToUpdate,
    viewGroupsToCreate,
    viewGroupsToUpdate,
    viewFieldsToCreate,
    viewFieldsToUpdate,
    viewFieldIdsToDelete,
  };
};
