import { t } from '@lingui/core/macro';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getIsMetadataItemCustom } from '@/object-metadata/utils/getIsMetadataItemCustom';
import { type FieldsWidgetGroup } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { FieldMetadataType } from 'twenty-shared/types';
import { isFieldMetadataEligibleForFieldsWidget } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

export const buildDefaultFieldsWidgetGroups = ({
  fields,
  labelIdentifierFieldMetadataItemId,
  workspaceCustomApplicationId,
}: {
  fields: FieldMetadataItem[];
  labelIdentifierFieldMetadataItemId: string | undefined;
  workspaceCustomApplicationId?: string | null;
}): FieldsWidgetGroup[] => {
  const eligibleFields = fields.filter(
    (field) =>
      field.isActive &&
      isFieldMetadataEligibleForFieldsWidget({
        fieldName: field.name,
        fieldType: field.type,
        isLabelIdentifierField: field.id === labelIdentifierFieldMetadataItemId,
      }),
  );

  const nonCustomFields = eligibleFields.filter(
    (field) => !getIsMetadataItemCustom(field, workspaceCustomApplicationId),
  );
  const customFields = eligibleFields.filter((field) =>
    getIsMetadataItemCustom(field, workspaceCustomApplicationId),
  );

  const isFieldVisible = (fieldType: FieldMetadataType) =>
    fieldType !== FieldMetadataType.RELATION &&
    fieldType !== FieldMetadataType.MORPH_RELATION;

  const groups: FieldsWidgetGroup[] = [];
  let globalIndex = 0;

  if (nonCustomFields.length > 0) {
    groups.push({
      id: uuidv4(),
      name: t`General`,
      position: 0,
      isVisible: true,
      isCollapsedByDefault: false,
      fields: nonCustomFields.map((field, index) => ({
        fieldMetadataItem: field,
        position: index,
        isVisible: isFieldVisible(field.type),
        globalIndex: globalIndex++,
      })),
    });
  }

  if (customFields.length > 0) {
    groups.push({
      id: uuidv4(),
      name: t`Other`,
      position: 1,
      isVisible: true,
      isCollapsedByDefault: false,
      fields: customFields.map((field, index) => ({
        fieldMetadataItem: field,
        position: index,
        isVisible: isFieldVisible(field.type),
        globalIndex: globalIndex++,
      })),
    });
  }

  return groups;
};
