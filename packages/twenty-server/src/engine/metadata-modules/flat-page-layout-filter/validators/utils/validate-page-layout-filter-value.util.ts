import { msg, t } from '@lingui/core/macro';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  FieldMetadataType,
  ViewFilterOperand,
  type PageLayoutFilterType,
} from 'twenty-shared/types';
import {
  arrayOfUuidOrVariableSchema,
  getPageLayoutFilterOperands,
  instantFilterValueSchema,
  isDefined,
  isRecordFilterOperandExpectingValue,
  isValidUuid,
  jsonRelationFilterValueSchema,
} from 'twenty-shared/utils';

import { type FlatFieldMetadataOptionMapsForOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-metadata.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getIncompatibleViewFilterOperandError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-incompatible-view-filter-operand-error.util';
import { getInvalidViewFilterValueAndSelectOptionErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-and-select-option-errors.util';
import { getInvalidViewFilterValueError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-error.util';

type FilterValueErrorsArgs = {
  filterValue: PageLayoutFilterDefaultValue;
  sourceFlatFieldMetadata: UniversalFlatFieldMetadata | undefined;
  targetFlatObjectMetadata:
    | Pick<UniversalFlatObjectMetadata, 'universalIdentifier'>
    | undefined;
  flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMapsForOptions;
};

type FilterValueError = Omit<FlatEntityValidationError, 'code'>;

const getDateValueErrors = ({
  filterValue: { operand, value },
}: Pick<FilterValueErrorsArgs, 'filterValue'>): FilterValueError[] => {
  const isInstantBoundary =
    (operand === ViewFilterOperand.IS_AFTER ||
      operand === ViewFilterOperand.IS_BEFORE) &&
    instantFilterValueSchema.safeParse(value).success;
  const filter = {
    fieldType: isInstantBoundary
      ? FieldMetadataType.DATE_TIME
      : FieldMetadataType.DATE,
    operand,
    subFieldName: undefined,
    relationTargetFieldType: undefined,
  };

  return [
    getIncompatibleViewFilterOperandError(filter) ??
      getInvalidViewFilterValueError({ ...filter, value }),
  ].filter(isDefined);
};

const getSelectValueErrors = ({
  filterValue: { operand, value },
  sourceFlatFieldMetadata,
  flatFieldMetadataOptionMaps,
}: FilterValueErrorsArgs): FilterValueError[] => {
  return getInvalidViewFilterValueAndSelectOptionErrors({
    operand,
    value,
    fieldType: FieldMetadataType.SELECT,
    subFieldName: undefined,
    relationTargetFieldType: undefined,
    selectOptionFlatFieldMetadata: sourceFlatFieldMetadata,
    flatFieldMetadataOptionMaps,
  });
};

const getRelationValueErrors = ({
  filterValue: { operand, value },
  targetFlatObjectMetadata,
}: Pick<
  FilterValueErrorsArgs,
  'filterValue' | 'targetFlatObjectMetadata'
>): FilterValueError[] => {
  const invalidValueError = getInvalidViewFilterValueError({
    operand,
    value,
    fieldType: FieldMetadataType.RELATION,
    subFieldName: undefined,
    relationTargetFieldType: undefined,
  });

  if (isDefined(invalidValueError)) {
    return [invalidValueError];
  }

  if (!isRecordFilterOperandExpectingValue(operand) && value !== '') {
    return [
      {
        message: t`Page layout relation filters checking emptiness take no value.`,
        userFriendlyMessage: msg`Filter value is not valid for this operand`,
      },
    ];
  }

  if (!isRecordFilterOperandExpectingValue(operand)) {
    return [];
  }

  const relationValue = jsonRelationFilterValueSchema.safeParse(value).data;

  if (relationValue?.isCurrentRecordSelected) {
    return [
      {
        message: t`The current record cannot be selected on page layout filters.`,
        userFriendlyMessage: msg`Choose records or Me`,
      },
    ];
  }

  // View filters allow workflow {{variables}} here; a dashboard has no workflow to resolve them.
  const selectedRecordIds =
    relationValue?.selectedRecordIds ??
    arrayOfUuidOrVariableSchema.parse(value);

  if (!selectedRecordIds.every(isValidUuid)) {
    return [
      {
        message: t`Page layout relation filters only accept record ids.`,
        userFriendlyMessage: msg`Choose records or Me`,
      },
    ];
  }

  if (
    relationValue?.isCurrentWorkspaceMemberSelected &&
    isDefined(targetFlatObjectMetadata) &&
    targetFlatObjectMetadata.universalIdentifier !==
      STANDARD_OBJECTS.workspaceMember.universalIdentifier
  ) {
    return [
      {
        message: t`Me can only be selected on relation filters targeting workspace members.`,
        userFriendlyMessage: msg`Me is only available for workspace members`,
      },
    ];
  }

  return [];
};

const getValueErrorsForFieldType =
  (fieldType: FieldMetadataType) =>
  ({
    filterValue: { operand, value },
  }: Pick<FilterValueErrorsArgs, 'filterValue'>): FilterValueError[] =>
    [
      getInvalidViewFilterValueError({
        operand,
        value,
        fieldType,
        subFieldName: undefined,
        relationTargetFieldType: undefined,
      }),
    ].filter(isDefined);

const GET_VALUE_ERRORS_BY_FILTER_TYPE: Record<
  PageLayoutFilterType,
  (args: FilterValueErrorsArgs) => FilterValueError[]
> = {
  DATE: getDateValueErrors,
  SELECT: getSelectValueErrors,
  RELATION: getRelationValueErrors,
  NUMBER: getValueErrorsForFieldType(FieldMetadataType.NUMBER),
  TEXT: getValueErrorsForFieldType(FieldMetadataType.TEXT),
  BOOLEAN: getValueErrorsForFieldType(FieldMetadataType.BOOLEAN),
};

// Without its source field, a value is only shape-checked: viewer values and unchanged defaults may hold stale options.
export const validatePageLayoutFilterValue = ({
  type,
  filterValue,
  sourceFlatFieldMetadata,
  targetFlatObjectMetadata,
  flatFieldMetadataOptionMaps = { byUniversalIdentifier: {} },
}: {
  type: PageLayoutFilterType;
  filterValue: PageLayoutFilterDefaultValue | null | undefined;
  sourceFlatFieldMetadata?: UniversalFlatFieldMetadata;
  targetFlatObjectMetadata?: Pick<
    UniversalFlatObjectMetadata,
    'universalIdentifier'
  >;
  flatFieldMetadataOptionMaps?: FlatFieldMetadataOptionMapsForOptions;
}): FlatEntityValidationError[] => {
  if (!isDefined(filterValue)) {
    return [];
  }

  const supportedOperands = getPageLayoutFilterOperands(type);

  if (!supportedOperands.includes(filterValue.operand)) {
    const operand = filterValue.operand;
    const supportedOperandList = supportedOperands.join(', ');

    return [
      {
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Operand "${operand}" is not supported on ${type} page layout filters. Supported operands: ${supportedOperandList}.`,
        userFriendlyMessage: msg`Filter operand is not supported for this field type`,
      },
    ];
  }

  return GET_VALUE_ERRORS_BY_FILTER_TYPE[type]({
    filterValue,
    sourceFlatFieldMetadata,
    targetFlatObjectMetadata,
    flatFieldMetadataOptionMaps,
  }).map((error) => ({
    ...error,
    code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
  }));
};
