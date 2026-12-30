import { getFieldMetadataItemCategories } from '@/object-metadata/utils/getFieldMetadataItemCategories';
import { isCompositeSubFieldAvailableForField } from '@/object-metadata/utils/isCompositeSubFieldAvailableForField';
import { getLinksVariant } from '@/object-record/spreadsheet-import/utils/getLinksVariant';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';

import { getCategorySelectFieldType } from '@/object-record/spreadsheet-import/utils/getCategorySelectFieldType';
import { getSpreadSheetFieldValidationDefinitions } from '@/object-record/spreadsheet-import/utils/getSpreadSheetFieldValidationDefinitions';
import { getRelationConnectSubFieldKey } from '@/object-record/spreadsheet-import/utils/spreadSheetGetRelationConnectSubFieldKey';
import { getCompositeSubFieldKey } from '@/object-record/spreadsheet-import/utils/spreadsheetImportGetCompositeSubFieldKey';
import { getCompositeSubFieldLabelWithFieldLabel } from '@/object-record/spreadsheet-import/utils/spreadsheetImportGetCompositeSubFieldLabelWithFieldLabel';
import { getRelationConnectSubFieldLabel } from '@/object-record/spreadsheet-import/utils/spreadsheetImportGetRelationConnectSubFieldLabel';
import { SETTINGS_COMPOSITE_FIELD_TYPE_CONFIGS } from '@/settings/data-model/constants/SettingsCompositeFieldTypeConfigs';
import { type CompositeFieldType } from '@/settings/data-model/types/CompositeFieldType';
import {
  type SpreadsheetImportField,
  type SpreadsheetImportFields,
} from '@/spreadsheet-import/types';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { COMPOSITE_FIELD_SUB_FIELD_LABELS } from 'twenty-shared/constants';
import {
  assertUnreachable,
  getUniqueConstraintsFields,
  isDefined,
} from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { FieldMetadataType, RelationType } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

const getSourceLocaleAlternateMatches = ({
  label,
  sourceLocaleLabel,
}: {
  label: string;
  sourceLocaleLabel: string;
}): Partial<SpreadsheetImportField> =>
  label === sourceLocaleLabel ? {} : { alternateMatches: [sourceLocaleLabel] };

export const useBuildSpreadsheetImportFields = () => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const buildSpreadsheetImportFields = (
    fieldMetadataItems: FieldMetadataItem[],
  ): SpreadsheetImportFields => {
    return fieldMetadataItems
      .filter((field) => field.type !== FieldMetadataType.ACTOR)
      .flatMap((fieldMetadataItem) =>
        buildSpreadsheetImportField(fieldMetadataItem),
      );
  };

  const buildSpreadsheetImportField = (
    fieldMetadataItem: FieldMetadataItem,
    relationConnectFieldOverrides?: Partial<SpreadsheetImportField>,
  ) => {
    switch (fieldMetadataItem.type) {
      case FieldMetadataType.ADDRESS:
      case FieldMetadataType.CURRENCY:
      case FieldMetadataType.EMAILS:
      case FieldMetadataType.FULL_NAME:
      case FieldMetadataType.LINKS:
      case FieldMetadataType.PHONES:
      case FieldMetadataType.RICH_TEXT:
        return handleCompositeFields({
          fieldMetadataItem,
          fieldType: fieldMetadataItem.type,
        });
      case FieldMetadataType.RELATION:
        return handleRelationField(fieldMetadataItem);
      case FieldMetadataType.SELECT:
      case FieldMetadataType.MULTI_SELECT:
        return [
          handleSelectField(
            fieldMetadataItem,
            fieldMetadataItem.type === FieldMetadataType.MULTI_SELECT,
            relationConnectFieldOverrides,
          ),
        ];
      case FieldMetadataType.BOOLEAN:
        return [
          createBaseField(fieldMetadataItem, {
            fieldType: { type: 'checkbox' },
            ...(isDefined(relationConnectFieldOverrides)
              ? relationConnectFieldOverrides
              : {}),
          }),
        ];
      case FieldMetadataType.DATE_TIME:
      case FieldMetadataType.DATE:
      case FieldMetadataType.NUMBER:
      case FieldMetadataType.NUMERIC:
      case FieldMetadataType.TEXT:
      case FieldMetadataType.UUID:
      case FieldMetadataType.ARRAY:
      case FieldMetadataType.RATING:
      case FieldMetadataType.RAW_JSON:
        return [
          createBaseField(fieldMetadataItem, relationConnectFieldOverrides),
        ];

      case FieldMetadataType.FILES:
      case FieldMetadataType.POSITION:
      case FieldMetadataType.MORPH_RELATION:
      case FieldMetadataType.ACTOR:
      case FieldMetadataType.TS_VECTOR:
      case FieldMetadataType.AVATAR:
      case FieldMetadataType.ICON:
        return [];

      default:
        return assertUnreachable(fieldMetadataItem.type);
    }
  };

  const createBaseField = (
    fieldMetadataItem: FieldMetadataItem,
    overrides: Partial<SpreadsheetImportField> = {},
  ): SpreadsheetImportField => {
    return {
      Icon: getIcon(fieldMetadataItem.icon),
      label: fieldMetadataItem.label,
      key: fieldMetadataItem.name,
      fieldMetadataItemId: fieldMetadataItem.id,
      fieldType: { type: 'input' },
      fieldMetadataType: fieldMetadataItem.type,
      fieldValidationDefinitions: getSpreadSheetFieldValidationDefinitions({
        type: fieldMetadataItem.type,
        fieldName: fieldMetadataItem.label,
        linksVariant: getLinksVariant(fieldMetadataItem),
      }),
      isNestedField: false,
      ...overrides,
    };
  };

  const handleCompositeFields = ({
    fieldMetadataItem,
    fieldType,
  }: {
    fieldMetadataItem: FieldMetadataItem;
    fieldType: CompositeFieldType;
  }) => {
    const spreadsheetImportFields: SpreadsheetImportField[] = [];

    SETTINGS_COMPOSITE_FIELD_TYPE_CONFIGS[fieldType].subFields.forEach(
      (subField) => {
        const { subFieldName, isImportable, subFieldLabel } = subField;

        if (
          !isImportable ||
          !isCompositeSubFieldAvailableForField({ subField, fieldMetadataItem })
        ) {
          return;
        }

        const categories = getFieldMetadataItemCategories(fieldMetadataItem);

        const label = getCompositeSubFieldLabelWithFieldLabel(
          fieldMetadataItem,
          t(subFieldLabel),
        );

        spreadsheetImportFields.push(
          createBaseField(fieldMetadataItem, {
            label,
            ...getSourceLocaleAlternateMatches({
              label,
              sourceLocaleLabel: getCompositeSubFieldLabelWithFieldLabel(
                fieldMetadataItem,
                COMPOSITE_FIELD_SUB_FIELD_LABELS[fieldType][subFieldName],
              ),
            }),
            key: getCompositeSubFieldKey(fieldMetadataItem, subFieldName),
            fieldValidationDefinitions:
              getSpreadSheetFieldValidationDefinitions({
                type: fieldMetadataItem.type,
                fieldName: label,
                subFieldKey: subFieldName,
                linksVariant: getLinksVariant(fieldMetadataItem),
                categoryValues: categories.map((category) => category.value),
              }),
            isNestedField: true,
            isCompositeSubField: true,
            compositeSubFieldKey: subFieldName,
            ...(subFieldName === 'primaryPhoneCategory' && {
              fieldType: getCategorySelectFieldType({ categories, getIcon }),
            }),
          }),
        );
      },
    );

    return spreadsheetImportFields;
  };

  const handleCompositeFieldFromRelationConnectField = ({
    fieldMetadataItem,
    uniqueConstraintField,
    uniqueConstraintType,
  }: {
    fieldMetadataItem: FieldMetadataItem;
    uniqueConstraintField: FieldMetadataItem;
    uniqueConstraintType: CompositeFieldType;
  }) => {
    const spreadsheetImportFields: SpreadsheetImportField[] = [];

    SETTINGS_COMPOSITE_FIELD_TYPE_CONFIGS[
      uniqueConstraintType
    ].subFields.forEach(
      ({
        subFieldName,
        subFieldLabel,
        isImportable,
        isIncludedInUniqueConstraint,
      }) => {
        if (!isImportable || !isIncludedInUniqueConstraint) {
          return;
        }

        const label = getRelationConnectSubFieldLabel(
          fieldMetadataItem,
          uniqueConstraintField,
          t(subFieldLabel),
        );

        spreadsheetImportFields.push(
          createBaseField(fieldMetadataItem, {
            label,
            ...getSourceLocaleAlternateMatches({
              label,
              sourceLocaleLabel: getRelationConnectSubFieldLabel(
                fieldMetadataItem,
                uniqueConstraintField,
                COMPOSITE_FIELD_SUB_FIELD_LABELS[uniqueConstraintType][
                  subFieldName
                ],
              ),
            }),
            key: getRelationConnectSubFieldKey(
              fieldMetadataItem,
              uniqueConstraintField,
              subFieldName,
            ),
            fieldValidationDefinitions:
              getSpreadSheetFieldValidationDefinitions({
                type: uniqueConstraintField.type,
                fieldName: uniqueConstraintField.name,
                subFieldKey: subFieldName,
                linksVariant: getLinksVariant(uniqueConstraintField),
              }),
            isNestedField: true,
            isCompositeSubField: true,
            compositeSubFieldKey: subFieldName,
            uniqueFieldMetadataItem: uniqueConstraintField,
            isRelationConnectField: true,
          }),
        );
      },
    );

    return spreadsheetImportFields;
  };

  const handleSelectField = (
    fieldMetadataItem: FieldMetadataItem,
    isMulti = false,
    subFieldOverrides?: Record<string, any>,
  ) =>
    createBaseField(fieldMetadataItem, {
      fieldType: {
        type: isMulti ? 'multiSelect' : 'select',
        options:
          fieldMetadataItem.options?.map((option) => ({
            label: option.label,
            value: option.value,
            color: option.color,
          })) || [],
        ...(isDefined(subFieldOverrides) ? subFieldOverrides : {}),
      },
      fieldValidationDefinitions: getSpreadSheetFieldValidationDefinitions({
        type: fieldMetadataItem.type,
        fieldName: `${fieldMetadataItem.label} (ID)`,
      }),
    });

  const handleRelationField = (fieldMetadataItem: FieldMetadataItem) => {
    const spreadsheetImportFields: SpreadsheetImportField[] = [];

    const isManyToOneRelation =
      fieldMetadataItem.relation?.type === RelationType.MANY_TO_ONE;

    const targetObjectMetadataItem = objectMetadataItems?.find(
      (objectMetadataItem) =>
        objectMetadataItem.id ===
        fieldMetadataItem.relation?.targetObjectMetadata.id,
    );

    if (isManyToOneRelation && isDefined(targetObjectMetadataItem)) {
      const uniqueConstraintFields = getUniqueConstraintsFields<
        FieldMetadataItem,
        EnrichedObjectMetadataItem
      >(targetObjectMetadataItem);

      //todo - update logic when composite unique indexes will be supported
      for (const uniqueConstraintField of uniqueConstraintFields.flat()) {
        if (isCompositeFieldType(uniqueConstraintField.type)) {
          spreadsheetImportFields.push(
            ...handleCompositeFieldFromRelationConnectField({
              fieldMetadataItem,
              uniqueConstraintField,
              uniqueConstraintType: uniqueConstraintField.type,
            }),
          );
        } else {
          spreadsheetImportFields.push(
            ...buildSpreadsheetImportField(uniqueConstraintField, {
              Icon: getIcon(fieldMetadataItem.icon),
              isNestedField: true,
              isCompositeSubField: false,
              isRelationConnectField: true,
              fieldMetadataItemId: fieldMetadataItem.id,
              fieldMetadataType: FieldMetadataType.RELATION,
              uniqueFieldMetadataItem: uniqueConstraintField,
              label: getRelationConnectSubFieldLabel(
                fieldMetadataItem,
                uniqueConstraintField,
              ),
              key: getRelationConnectSubFieldKey(
                fieldMetadataItem,
                uniqueConstraintField,
              ),
            }),
          );
        }
      }
    }

    return spreadsheetImportFields;
  };

  return { buildSpreadsheetImportFields };
};
