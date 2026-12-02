import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';
import {
  convertViewFilterValueToString,
  isCurrentRecordViewFilter,
  isDefined,
  isEmptyObject,
  isNonEmptyArray,
  isPlainObject,
  isRecordFilterOperandExpectingValue,
  isRecordFilterValueValid,
} from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getCompositeSubfieldNames } from 'src/engine/metadata-modules/page-layout-widget/utils/get-composite-subfield-names.util';
import { type UpdatePageLayoutWidgetViewInput } from 'src/engine/metadata-modules/page-layout/tools/schemas/update-page-layout-widget-view-input.schema';
import { type WidgetView } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-details.type';
import { buildInvalidViewDataException } from 'src/engine/metadata-modules/page-layout/tools/utils/build-invalid-view-data-exception.util';
import { findDuplicateValue } from 'src/engine/metadata-modules/page-layout/tools/utils/find-duplicate-value.util';
import { resolveWidgetViewFieldByNameOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-view-field-by-name-or-throw.util';
import { type UpsertViewWidgetViewFilterGroupInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-filter-group.input';
import { type UpsertViewWidgetViewFilterInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-filter.input';

type WidgetViewFilterInput = NonNullable<
  UpdatePageLayoutWidgetViewInput['filters']
>[number];

type WidgetViewFilterGroupInput = NonNullable<
  UpdatePageLayoutWidgetViewInput['filterGroups']
>[number];

const validateFilterGroupsOrThrow = (
  filterGroups: WidgetViewFilterGroupInput[],
) => {
  const duplicateGroupId = findDuplicateValue(
    filterGroups.map((filterGroup) => filterGroup.id),
  );

  if (isDefined(duplicateGroupId)) {
    throw buildInvalidViewDataException(
      `Filter group id "${duplicateGroupId}" is used twice.`,
    );
  }

  const groupInputById = new Map(
    filterGroups.map((filterGroup) => [filterGroup.id, filterGroup]),
  );

  const rootGroups = filterGroups.filter(
    (filterGroup) => !isDefined(filterGroup.parentFilterGroupId),
  );

  if (rootGroups.length > 1) {
    throw buildInvalidViewDataException(
      'Only one top-level filter group is applied. Nest the others under it with parentFilterGroupId.',
    );
  }

  for (const filterGroup of filterGroups) {
    if (!isDefined(filterGroup.parentFilterGroupId)) {
      continue;
    }

    const parentGroup = groupInputById.get(filterGroup.parentFilterGroupId);

    if (!isDefined(parentGroup)) {
      throw buildInvalidViewDataException(
        `Filter group "${filterGroup.id}" references parentFilterGroupId "${filterGroup.parentFilterGroupId}", which is not in filterGroups.`,
      );
    }

    if (isDefined(parentGroup.parentFilterGroupId)) {
      throw buildInvalidViewDataException(
        `Filter groups nest one level deep: the parent of "${filterGroup.id}" must be the top-level group.`,
      );
    }
  }
};

const validateSubFieldNameOrThrow = ({
  subFieldName,
  flatFieldMetadata,
}: {
  subFieldName: string;
  flatFieldMetadata: Pick<FlatFieldMetadata, 'name' | 'type'>;
}) => {
  const subFieldNames = getCompositeSubfieldNames(flatFieldMetadata.type);

  if (!isNonEmptyArray(subFieldNames)) {
    throw buildInvalidViewDataException(
      `subFieldName only applies to composite fields; "${flatFieldMetadata.name}" is ${flatFieldMetadata.type}.`,
    );
  }

  if (!subFieldNames.includes(subFieldName)) {
    throw buildInvalidViewDataException(
      `"${subFieldName}" is not a sub-field of "${flatFieldMetadata.name}" (${flatFieldMetadata.type}). Candidates: ${subFieldNames.join(', ')}.`,
    );
  }
};

const resolveRelationTargetFlatFieldMetadataOrThrow = ({
  filter,
  flatFieldMetadata,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  filter: Pick<WidgetViewFilterInput, 'fieldName' | 'relationTargetFieldName'>;
  flatFieldMetadata: Pick<
    FlatFieldMetadata,
    'type' | 'relationTargetObjectMetadataId'
  >;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): FlatFieldMetadata | undefined => {
  if (!isDefined(filter.relationTargetFieldName)) {
    return undefined;
  }

  if (
    flatFieldMetadata.type !== FieldMetadataType.RELATION ||
    !isDefined(flatFieldMetadata.relationTargetObjectMetadataId)
  ) {
    throw buildInvalidViewDataException(
      `relationTargetFieldName only applies to relation fields; "${filter.fieldName}" is ${flatFieldMetadata.type}.`,
    );
  }

  const relationTargetFlatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: flatFieldMetadata.relationTargetObjectMetadataId,
    flatEntityMaps: flatObjectMetadataMaps,
  });
  if (!isDefined(relationTargetFlatObjectMetadata)) {
    throw buildInvalidViewDataException(
      `Relation target object for "${filter.fieldName}" was not found.`,
    );
  }

  return resolveWidgetViewFieldByNameOrThrow({
    fieldName: filter.relationTargetFieldName,
    flatObjectMetadata: relationTargetFlatObjectMetadata,
    flatFieldMetadataMaps,
  });
};

export const computeWidgetViewFiltersUpsert = ({
  filters,
  filterGroups = [],
  view,
  flatFieldMetadataMaps,
  flatObjectMetadataMaps,
}: {
  filters: WidgetViewFilterInput[];
  filterGroups?: WidgetViewFilterGroupInput[];
  view: Pick<WidgetView, 'objectMetadata' | 'viewFilters' | 'viewFilterGroups'>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
}): {
  viewFilters: UpsertViewWidgetViewFilterInput[];
  viewFilterGroups: UpsertViewWidgetViewFilterGroupInput[];
} => {
  const viewFilters = view.viewFilters ?? [];
  const anchorFilters = viewFilters.filter(isCurrentRecordViewFilter);

  if (anchorFilters.some((anchor) => isDefined(anchor.viewFilterGroupId))) {
    throw buildInvalidViewDataException(
      "This widget's record scope filter sits inside a filter group; ask the user to edit its filters in Edit Layout.",
    );
  }

  validateFilterGroupsOrThrow(filterGroups);

  const duplicateFilterId = findDuplicateValue(
    filters.map((filter) => filter.id).filter(isDefined),
  );

  if (isDefined(duplicateFilterId)) {
    throw buildInvalidViewDataException(
      `Filter id "${duplicateFilterId}" is used twice in filters. Omit id on the new filters.`,
    );
  }

  const existingFilterGroupIds = new Set(
    (view.viewFilterGroups ?? []).map((viewFilterGroup) => viewFilterGroup.id),
  );
  const userViewFilterById = new Map(
    viewFilters
      .filter((viewFilter) => !isCurrentRecordViewFilter(viewFilter))
      .map((viewFilter) => [viewFilter.id, viewFilter]),
  );
  const filterGroupIdByKey = new Map(
    filterGroups.map((filterGroup) => [
      filterGroup.id,
      existingFilterGroupIds.has(filterGroup.id) ? filterGroup.id : v4(),
    ]),
  );

  const filterCountByGroupKey = new Map<string, number>();

  const userViewFilters = filters.map<UpsertViewWidgetViewFilterInput>(
    (filter) => {
      const flatFieldMetadata = resolveWidgetViewFieldByNameOrThrow({
        fieldName: filter.fieldName,
        flatObjectMetadata: view.objectMetadata,
        flatFieldMetadataMaps,
      });

      if (isCurrentRecordViewFilter({ value: filter.value })) {
        throw buildInvalidViewDataException(
          "Filter values cannot use isCurrentRecordSelected: the widget's record scope is kept automatically.",
        );
      }

      const existingViewFilter = isDefined(filter.id)
        ? userViewFilterById.get(filter.id)
        : undefined;
      const existingFilterId = existingViewFilter?.id;

      const relationTargetFlatFieldMetadata =
        resolveRelationTargetFlatFieldMetadataOrThrow({
          filter,
          flatFieldMetadata,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
        });

      if (isDefined(filter.subFieldName)) {
        validateSubFieldNameOrThrow({
          subFieldName: filter.subFieldName,
          flatFieldMetadata:
            relationTargetFlatFieldMetadata ?? flatFieldMetadata,
        });
      }

      const value = convertViewFilterValueToString(filter.value ?? '');
      const expectsValue = isRecordFilterOperandExpectingValue(filter.operand);
      const isEmptyValue =
        !isRecordFilterValueValid({ operand: filter.operand, value }) ||
        (expectsValue &&
          isPlainObject(filter.value) &&
          isEmptyObject(filter.value));
      if (isEmptyValue) {
        const isUnchangedFilter =
          isDefined(existingViewFilter) &&
          existingViewFilter.fieldMetadataId === flatFieldMetadata.id &&
          (existingViewFilter.relationTargetFieldMetadataId ?? null) ===
            (relationTargetFlatFieldMetadata?.id ?? null) &&
          (existingViewFilter.subFieldName ?? null) ===
            (filter.subFieldName ?? null) &&
          existingViewFilter.operand === filter.operand &&
          convertViewFilterValueToString(existingViewFilter.value ?? '') ===
            value;
        if (!isUnchangedFilter) {
          throw buildInvalidViewDataException(
            `Filter on "${filter.fieldName}" with operand ${filter.operand} needs a value.`,
          );
        }
      }

      const valueFieldType = (
        relationTargetFlatFieldMetadata ?? flatFieldMetadata
      ).type;
      if (
        isPlainObject(filter.value) &&
        expectsValue &&
        valueFieldType !== FieldMetadataType.RELATION &&
        valueFieldType !== FieldMetadataType.MORPH_RELATION &&
        !(
          valueFieldType === FieldMetadataType.ACTOR &&
          filter.subFieldName === 'workspaceMemberId'
        ) &&
        filter.operand !== ViewFilterOperand.IS_BETWEEN
      ) {
        throw buildInvalidViewDataException(
          `Filter on "${filter.fieldName}" does not accept an object value for ${filter.operand}.`,
        );
      }

      const groupKey = filter.filterGroupId;
      const viewFilterGroupId = isDefined(groupKey)
        ? filterGroupIdByKey.get(groupKey)
        : null;

      if (isDefined(groupKey) && !isDefined(viewFilterGroupId)) {
        throw buildInvalidViewDataException(
          `Filter on "${filter.fieldName}" references filterGroupId "${groupKey}", which is not in filterGroups.`,
        );
      }

      const positionInViewFilterGroup = isDefined(groupKey)
        ? (filterCountByGroupKey.get(groupKey) ?? 0)
        : null;

      if (isDefined(groupKey)) {
        filterCountByGroupKey.set(
          groupKey,
          (positionInViewFilterGroup ?? 0) + 1,
        );
      }

      return {
        ...(isDefined(existingFilterId) && { id: existingFilterId }),
        fieldMetadataId: flatFieldMetadata.id,
        operand: filter.operand,
        value,
        viewFilterGroupId: viewFilterGroupId ?? null,
        positionInViewFilterGroup,
        subFieldName: filter.subFieldName ?? null,
        relationTargetFieldMetadataId:
          relationTargetFlatFieldMetadata?.id ?? null,
      };
    },
  );

  const childGroupCountByParentKey = new Map<string, number>();

  const viewFilterGroups =
    filterGroups.map<UpsertViewWidgetViewFilterGroupInput>((filterGroup) => {
      const parentKey = filterGroup.parentFilterGroupId;

      if (!isDefined(parentKey)) {
        return {
          id: filterGroupIdByKey.get(filterGroup.id),
          logicalOperator: filterGroup.logicalOperator,
          parentViewFilterGroupId: null,
          positionInViewFilterGroup: null,
        };
      }

      const siblingIndex = childGroupCountByParentKey.get(parentKey) ?? 0;

      childGroupCountByParentKey.set(parentKey, siblingIndex + 1);

      return {
        id: filterGroupIdByKey.get(filterGroup.id),
        logicalOperator: filterGroup.logicalOperator,
        parentViewFilterGroupId: filterGroupIdByKey.get(parentKey) ?? null,
        positionInViewFilterGroup:
          (filterCountByGroupKey.get(parentKey) ?? 0) + siblingIndex,
      };
    });

  return {
    viewFilters: [
      ...anchorFilters.map<UpsertViewWidgetViewFilterInput>((anchor) => ({
        id: anchor.id,
        fieldMetadataId: anchor.fieldMetadataId,
        operand: anchor.operand,
        value: anchor.value,
        viewFilterGroupId: null,
        positionInViewFilterGroup: anchor.positionInViewFilterGroup,
        subFieldName: anchor.subFieldName,
        relationTargetFieldMetadataId: anchor.relationTargetFieldMetadataId,
      })),
      ...userViewFilters,
    ],
    viewFilterGroups,
  };
};
