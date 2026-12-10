import { msg, t } from '@lingui/core/macro';
import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';
import { instantFilterValueSchema, isDefined } from 'twenty-shared/utils';

import { type FlatFieldMetadataOptionMapsForOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getIncompatibleViewFilterOperandError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-incompatible-view-filter-operand-error.util';
import { getInvalidViewFilterValueAndSelectOptionErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-and-select-option-errors.util';
import { getInvalidViewFilterValueError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-error.util';

const SELECT_PAGE_LAYOUT_FILTER_OPERANDS: ViewFilterOperand[] = [
  ViewFilterOperand.IS,
  ViewFilterOperand.IS_NOT,
];

type DefaultValueErrorsArgs = {
  defaultValue: PageLayoutFilterDefaultValue;
  sourceFlatFieldMetadata: UniversalFlatFieldMetadata | undefined;
  flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMapsForOptions;
};

type DefaultValueError = Omit<FlatEntityValidationError, 'code'>;

const getDateDefaultValueErrors = ({
  defaultValue: { operand, value },
}: Pick<DefaultValueErrorsArgs, 'defaultValue'>): DefaultValueError[] => {
  if (operand === ViewFilterOperand.IS_RELATIVE) {
    return [
      {
        message: t`Relative dates are not supported on page layout filters.`,
        userFriendlyMessage: msg`Relative dates are not supported on dashboard filters`,
      },
    ];
  }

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

const getSelectDefaultValueErrors = ({
  defaultValue: { operand, value },
  sourceFlatFieldMetadata,
  flatFieldMetadataOptionMaps,
}: DefaultValueErrorsArgs): DefaultValueError[] => {
  if (!SELECT_PAGE_LAYOUT_FILTER_OPERANDS.includes(operand)) {
    return [
      {
        message: t`Operand "${operand}" is not supported on select page layout filters. Supported operands: IS, IS_NOT.`,
        userFriendlyMessage: msg`Filter operand is not supported for this field type`,
      },
    ];
  }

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

const GET_DEFAULT_VALUE_ERRORS_BY_FILTER_TYPE: Record<
  PageLayoutFilterType,
  (args: DefaultValueErrorsArgs) => DefaultValueError[]
> = {
  DATE: getDateDefaultValueErrors,
  SELECT: getSelectDefaultValueErrors,
};

// Without a source field, select options are not checked: dashboard viewers may keep stale ones.
export const validatePageLayoutFilterDefaultValue = ({
  type,
  defaultValue,
  sourceFlatFieldMetadata,
  flatFieldMetadataOptionMaps = { byUniversalIdentifier: {} },
}: {
  type: PageLayoutFilterType;
  defaultValue: PageLayoutFilterDefaultValue | null | undefined;
  sourceFlatFieldMetadata?: UniversalFlatFieldMetadata;
  flatFieldMetadataOptionMaps?: FlatFieldMetadataOptionMapsForOptions;
}): FlatEntityValidationError[] => {
  if (!isDefined(defaultValue)) {
    return [];
  }

  return GET_DEFAULT_VALUE_ERRORS_BY_FILTER_TYPE[type]({
    defaultValue,
    sourceFlatFieldMetadata,
    flatFieldMetadataOptionMaps,
  }).map((error) => ({
    ...error,
    code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
  }));
};
