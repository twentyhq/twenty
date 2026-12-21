import isEmpty from 'lodash.isempty';
import { findById, isDefined } from 'twenty-shared/utils';

import { type View } from '@/views/types/View';
import { type ViewField } from '@/views/types/ViewField';
import {
  type ViewDraft,
  type ViewFieldChanges,
} from '@/views/view-draft/types/ViewDraft';
import { getViewFieldChanges } from '@/views/view-draft/utils/getViewFieldChanges';

export const setViewFieldsInViewDraft = ({
  view,
  viewDraft,
  viewFields,
}: {
  view: View;
  viewDraft: ViewDraft;
  viewFields: ViewField[];
}): ViewDraft => {
  const nextViewFieldIds = new Set(viewFields.map(({ id }) => id));

  const createdViewFields: ViewField[] = [];
  const nextViewFieldChangesById: Record<string, ViewFieldChanges> = {};

  for (const viewField of viewFields) {
    const savedViewField = view.viewFields.find(findById(viewField.id));

    if (isDefined(savedViewField)) {
      nextViewFieldChangesById[viewField.id] = getViewFieldChanges({
        viewField,
        savedViewField,
      });
    } else {
      createdViewFields.push(viewField);
    }
  }

  return {
    ...viewDraft,
    createdViewFields: [
      ...viewDraft.createdViewFields.filter(
        ({ id }) => !nextViewFieldIds.has(id),
      ),
      ...createdViewFields,
    ],
    viewFieldChangesById: Object.fromEntries(
      Object.entries({
        ...viewDraft.viewFieldChangesById,
        ...nextViewFieldChangesById,
      }).filter(([, viewFieldChanges]) => !isEmpty(viewFieldChanges)),
    ),
    removedViewFieldIds: viewDraft.removedViewFieldIds.filter(
      (viewFieldId) => !nextViewFieldIds.has(viewFieldId),
    ),
  };
};
