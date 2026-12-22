import { type ViewField } from '@/views/types/ViewField';
import { type ViewFieldChanges } from '@/views/view-draft/types/ViewDraft';
import { getDirtyFields } from '~/utils/getDirtyFields';
import { removeTypenames } from '~/utils/removeTypenames';

export const pickEditableViewFieldProperties = ({
  position,
  size,
  isVisible,
  aggregateOperation,
  relationScope,
  relationTargetFieldMetadataId,
  label,
}: Omit<ViewField, 'definition'>): ViewFieldChanges => ({
  position,
  size,
  isVisible,
  aggregateOperation,
  relationScope: removeTypenames(relationScope) ?? null,
  relationTargetFieldMetadataId: relationTargetFieldMetadataId ?? null,
  label: label ?? null,
});

export const getViewFieldChanges = ({
  viewField,
  savedViewField,
}: {
  viewField: Omit<ViewField, 'definition'>;
  savedViewField: ViewField;
}): ViewFieldChanges =>
  getDirtyFields(
    pickEditableViewFieldProperties(viewField),
    pickEditableViewFieldProperties(savedViewField),
  );
