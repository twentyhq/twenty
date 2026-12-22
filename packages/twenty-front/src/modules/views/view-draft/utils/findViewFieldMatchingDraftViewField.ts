import { isCanonicalRecordField } from '@/object-record/record-field/utils/isCanonicalRecordField';
import { type ViewField } from '@/views/types/ViewField';

// A field has a single canonical column, so one a teammate added meanwhile is the draft's column
export const findViewFieldMatchingDraftViewField = ({
  viewFields,
  draftViewField,
}: {
  viewFields: ViewField[];
  draftViewField: ViewField;
}) =>
  viewFields.find((viewField) => viewField.id === draftViewField.id) ??
  viewFields.find(
    (viewField) =>
      viewField.fieldMetadataId === draftViewField.fieldMetadataId &&
      isCanonicalRecordField(viewField) &&
      isCanonicalRecordField(draftViewField),
  );
