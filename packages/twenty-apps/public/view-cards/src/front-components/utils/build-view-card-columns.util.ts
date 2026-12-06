import { isDefined } from 'twenty-sdk/utils';

import { VIEW_CARD_COLUMN_MINIMUM_WIDTH } from 'src/front-components/constants/view-card-column-minimum-width';
import { type ViewCardColumn } from 'src/front-components/types/view-card-column.type';
import { type ViewCardField } from 'src/front-components/types/view-card-field.type';

type ViewCardViewField = {
  fieldMetadataId: string;
  isVisible: boolean;
  position: number;
  size: number;
};

// The label identifier always leads, even when the view hides it, as in the record table
export const buildViewCardColumns = ({
  viewFields,
  fields,
  labelIdentifierFieldMetadataId,
}: {
  viewFields: ViewCardViewField[];
  fields: ViewCardField[];
  labelIdentifierFieldMetadataId: string | undefined;
}): ViewCardColumn[] => {
  const fieldsById = new Map(fields.map((field) => [field.id, field]));
  const viewFieldsByFieldId = new Map(
    viewFields.map((viewField) => [viewField.fieldMetadataId, viewField]),
  );

  const toColumn = (field: ViewCardField): ViewCardColumn => ({
    field,
    width: Math.max(
      viewFieldsByFieldId.get(field.id)?.size ?? 0,
      VIEW_CARD_COLUMN_MINIMUM_WIDTH,
    ),
    isLabelIdentifier: field.id === labelIdentifierFieldMetadataId,
  });

  const labelIdentifierField = isDefined(labelIdentifierFieldMetadataId)
    ? fieldsById.get(labelIdentifierFieldMetadataId)
    : undefined;

  const visibleFields = [...viewFields]
    .filter(
      (viewField) =>
        viewField.isVisible &&
        viewField.fieldMetadataId !== labelIdentifierFieldMetadataId,
    )
    .sort((first, second) => first.position - second.position)
    .map((viewField) => fieldsById.get(viewField.fieldMetadataId))
    .filter(isDefined);

  return [labelIdentifierField, ...visibleFields]
    .filter(isDefined)
    .map(toColumn);
};
