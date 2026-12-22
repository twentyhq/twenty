import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type ViewWithRelations } from '@/views/types/ViewWithRelations';
import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';
import { findViewFieldMatchingDraftViewField } from '@/views/view-draft/utils/findViewFieldMatchingDraftViewField';
import { isViewDraftReplacingGroupBy } from '@/views/view-draft/utils/isViewDraftReplacingGroupBy';

export const applyViewDraftToView = ({
  view,
  viewDraft,
}: {
  view: ViewWithRelations;
  viewDraft: ViewDraft;
}): ViewWithRelations => {
  const remainingViewFields = view.viewFields.filter(
    (viewField) => !viewDraft.removedViewFieldIds.includes(viewField.id),
  );

  const createdViewFieldByViewFieldId = new Map(
    viewDraft.createdViewFields.map((draftViewField) => [
      findViewFieldMatchingDraftViewField({
        viewFields: remainingViewFields,
        draftViewField,
      })?.id ?? draftViewField.id,
      draftViewField,
    ]),
  );

  const remainingViewFieldIds = new Set(
    remainingViewFields.map((viewField) => viewField.id),
  );

  const viewFields = [
    ...remainingViewFields.map((viewField) => {
      const createdViewField = createdViewFieldByViewFieldId.get(viewField.id);
      const viewFieldChanges = viewDraft.viewFieldChangesById[viewField.id];

      return isDefined(createdViewField) || isDefined(viewFieldChanges)
        ? {
            ...viewField,
            ...createdViewField,
            ...viewFieldChanges,
            id: viewField.id,
          }
        : viewField;
    }),
    ...[...createdViewFieldByViewFieldId]
      .filter(([viewFieldId]) => !remainingViewFieldIds.has(viewFieldId))
      .map(([, createdViewField]) => createdViewField),
  ];

  const viewWithDraftSettings = {
    ...view,
    ...viewDraft.settings,
    ...viewDraft.filtersAndSorts,
    name: isNonEmptyString(viewDraft.settings.name?.trim())
      ? viewDraft.settings.name
      : view.name,
    viewFields,
  };

  if (isViewDraftReplacingGroupBy({ view, viewDraft })) {
    return { ...viewWithDraftSettings, viewGroups: viewDraft.viewGroups };
  }

  const draftViewGroupByFieldValue = new Map(
    viewDraft.viewGroups.map((viewGroup) => [viewGroup.fieldValue, viewGroup]),
  );
  const existingFieldValues = new Set(
    view.viewGroups.map((viewGroup) => viewGroup.fieldValue),
  );

  return {
    ...viewWithDraftSettings,
    viewGroups: [
      ...view.viewGroups.map((viewGroup) => {
        const draftViewGroup = draftViewGroupByFieldValue.get(
          viewGroup.fieldValue,
        );

        return isDefined(draftViewGroup)
          ? {
              ...viewGroup,
              isVisible: draftViewGroup.isVisible,
              position: draftViewGroup.position,
            }
          : viewGroup;
      }),
      ...viewDraft.viewGroups.filter(
        (viewGroup) => !existingFieldValues.has(viewGroup.fieldValue),
      ),
    ],
  };
};
