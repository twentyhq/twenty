import { msg, t } from '@lingui/core/macro';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  FieldMetadataType,
  type PageLayoutFilterType,
  type ViewFilterOperand,
} from 'twenty-shared/types';
import {
  getPageLayoutFilterValueIssue,
  isDefined,
  type PageLayoutFilterValueIssue,
} from 'twenty-shared/utils';

import { type FlatFieldMetadataOptionMapsForOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { isFlatFieldMetadataOfTypes } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-types.util';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-metadata.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getInvalidViewFilterSelectOptionError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-select-option-error.util';
import { getInvalidViewFilterValueErrorFromIssue } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-error-from-issue.util';

type FilterValueError = Omit<FlatEntityValidationError, 'code'>;

const getFilterValueIssueError = ({
  issue,
  type,
  operand,
}: {
  issue: PageLayoutFilterValueIssue;
  type: PageLayoutFilterType;
  operand: ViewFilterOperand;
}): FilterValueError => {
  switch (issue.code) {
    case 'UNSUPPORTED_OPERAND': {
      const supportedOperandList = issue.supportedOperands.join(', ');

      return {
        message: t`Operand "${operand}" is not supported on ${type} page layout filters. Supported operands: ${supportedOperandList}.`,
        userFriendlyMessage: msg`Filter operand is not supported for this field type`,
      };
    }
    case 'INVALID_VALUE':
      return getInvalidViewFilterValueErrorFromIssue(
        issue.filterValueValidationIssue,
      );
    case 'VALUE_ON_EMPTINESS_OPERAND':
      return {
        message: t`Page layout relation filters checking emptiness take no value.`,
        userFriendlyMessage: msg`Filter value is not valid for this operand`,
      };
    case 'CURRENT_RECORD_SELECTED':
      return {
        message: t`The current record cannot be selected on page layout filters.`,
        userFriendlyMessage: msg`Choose records or Me`,
      };
    case 'NOT_RECORD_IDS':
      return {
        message: t`Page layout relation filters only accept record ids.`,
        userFriendlyMessage: msg`Choose records or Me`,
      };
    case 'CURRENT_WORKSPACE_MEMBER_ON_OTHER_OBJECT':
      return {
        message: t`Me can only be selected on relation filters targeting workspace members.`,
        userFriendlyMessage: msg`Me is only available for workspace members`,
      };
  }
};

const getSelectOptionError = ({
  filterValue: { operand, value },
  sourceFlatFieldMetadata,
  flatFieldMetadataOptionMaps,
}: {
  filterValue: Pick<PageLayoutFilterDefaultValue, 'operand' | 'value'>;
  sourceFlatFieldMetadata: UniversalFlatFieldMetadata | undefined;
  flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMapsForOptions;
}): FilterValueError | undefined => {
  if (
    !isDefined(sourceFlatFieldMetadata) ||
    !isFlatFieldMetadataOfTypes(sourceFlatFieldMetadata, [
      FieldMetadataType.SELECT,
      FieldMetadataType.MULTI_SELECT,
    ])
  ) {
    return undefined;
  }

  return getInvalidViewFilterSelectOptionError({
    referencedFieldMetadata: sourceFlatFieldMetadata,
    flatFieldMetadataOptionMaps,
    operand,
    value,
  });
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

  const issue = getPageLayoutFilterValueIssue({
    type,
    filterValue,
    isTargetObjectWorkspaceMember: isDefined(targetFlatObjectMetadata)
      ? targetFlatObjectMetadata.universalIdentifier ===
        STANDARD_OBJECTS.workspaceMember.universalIdentifier
      : undefined,
  });

  const issueError = isDefined(issue)
    ? getFilterValueIssueError({ issue, type, operand: filterValue.operand })
    : undefined;

  const selectOptionError =
    type === 'SELECT' && issue?.code !== 'UNSUPPORTED_OPERAND'
      ? getSelectOptionError({
          filterValue,
          sourceFlatFieldMetadata,
          flatFieldMetadataOptionMaps,
        })
      : undefined;

  return [issueError, selectOptionError].filter(isDefined).map((error) => ({
    ...error,
    code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
  }));
};
