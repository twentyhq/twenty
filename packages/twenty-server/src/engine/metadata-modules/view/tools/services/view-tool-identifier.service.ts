import { Injectable } from '@nestjs/common';

import {
  FieldMetadataType,
  RelationType,
  ViewCalendarLayout,
  ViewType,
} from 'twenty-shared/types';
import {
  isDefined,
  isFieldMetadataDateKind,
  isFormulaFieldMetadata,
  isValidUuid,
  isWidgetViewType,
} from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { getObjectMetadataIdByName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-object-metadata-id-by-name.util';
import { type ViewFieldRelationScopeInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/view-field-relation-scope.input';
import { type ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import { resolveNullableName } from 'src/engine/metadata-modules/view/tools/utils/resolve-nullable-name.util';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { type SaveViewRelationScopeInput } from 'src/engine/metadata-modules/view/tools/schemas/save-view-input.schema';

type FieldReference = { fieldName?: string; fieldMetadataId?: string };

type FieldWithRelationTargetReference = FieldReference & {
  relationTargetFieldName?: string;
  relationTargetFieldMetadataId?: string;
};

type SaveViewIdentifiers = {
  existingViewId?: string;
  objectMetadataId: string;
  mainGroupByFieldMetadataId?: string | null;
  kanbanAggregateOperationFieldMetadataId?: string | null;
  calendarFieldMetadataId?: string;
  calendarEndFieldMetadataId?: string | null;
};

@Injectable()
export class ViewToolIdentifierService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async resolveObjectMetadataIdOrThrow({
    workspaceId,
    objectName,
  }: {
    workspaceId: string;
    objectName: string;
  }): Promise<string> {
    const { flatObjectMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectMetadataMaps'],
        },
      );

    const objectMetadataId = getObjectMetadataIdByName({
      flatObjectMetadataMaps,
      objectName,
    });

    if (!isDefined(objectMetadataId)) {
      throw new ViewException(
        `Object "${objectName}" not found. Use list_objects to list available objects.`,
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return objectMetadataId;
  }

  private async findFlatFieldMetadataByNameOrThrow({
    workspaceId,
    objectMetadataId,
    fieldName,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    fieldName: string;
  }): Promise<FlatFieldMetadata> {
    const { flatFieldMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatFieldMetadataMaps'],
        },
      );

    const fieldMetadata = Object.values(
      flatFieldMetadataMaps.byUniversalIdentifier,
    ).find(
      (field) =>
        field?.name === fieldName &&
        field?.objectMetadataId === objectMetadataId,
    );

    if (!isDefined(fieldMetadata)) {
      throw new ViewException(
        `Field "${fieldName}" not found on this object. Use list_fields to list available fields.`,
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return fieldMetadata;
  }

  async resolveFieldMetadataIdOrThrow({
    workspaceId,
    objectMetadataId,
    fieldName,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    fieldName: string;
  }): Promise<string> {
    const fieldMetadata = await this.findFlatFieldMetadataByNameOrThrow({
      workspaceId,
      objectMetadataId,
      fieldName,
    });

    return fieldMetadata.id;
  }

  async resolveGroupByFieldMetadataIdOrThrow({
    workspaceId,
    objectMetadataId,
    fieldName,
    viewType,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    fieldName: string;
    viewType: ViewType;
  }): Promise<string> {
    const fieldMetadata = await this.findFlatFieldMetadataByNameOrThrow({
      workspaceId,
      objectMetadataId,
      fieldName,
    });

    // Matches the app: widgets have no add-group flow, so only server-generated SELECT groups
    const isWidgetView = isWidgetViewType(viewType);
    const isGroupable =
      fieldMetadata.type === FieldMetadataType.SELECT ||
      (!isWidgetView &&
        isFlatFieldMetadataOfType(fieldMetadata, FieldMetadataType.RELATION) &&
        fieldMetadata.settings.relationType === RelationType.MANY_TO_ONE &&
        !isFormulaFieldMetadata(fieldMetadata));

    if (!isGroupable) {
      throw new ViewException(
        isWidgetView
          ? `Field "${fieldName}" (${fieldMetadata.type}) cannot group a widget view: only SELECT fields can.`
          : `Field "${fieldName}" (${fieldMetadata.type}) cannot group a view: use a SELECT field or a many-to-one relation (e.g. "company").`,
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return fieldMetadata.id;
  }

  async resolveCalendarFieldMetadataIdOrThrow({
    workspaceId,
    objectMetadataId,
    fieldName,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    fieldName: string;
  }): Promise<string> {
    const fieldMetadata = await this.findFlatFieldMetadataByNameOrThrow({
      workspaceId,
      objectMetadataId,
      fieldName,
    });

    if (!isFieldMetadataDateKind(fieldMetadata.type)) {
      throw new ViewException(
        `Field "${fieldName}" has type "${fieldMetadata.type}" and cannot be used as a calendar field. Only DATE or DATE_TIME fields are supported.`,
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return fieldMetadata.id;
  }

  private async findRelationTargetObjectMetadataIdOrThrow({
    workspaceId,
    relationFieldMetadataId,
  }: {
    workspaceId: string;
    relationFieldMetadataId: string;
  }): Promise<string> {
    const { flatFieldMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatFieldMetadataMaps'],
        },
      );

    const relationTargetObjectMetadataId = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: relationFieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    })?.relationTargetObjectMetadataId;

    if (!isDefined(relationTargetObjectMetadataId)) {
      throw new ViewException(
        'relationTargetFieldName and relationScope need a relation field.',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return relationTargetObjectMetadataId;
  }

  async resolveRelationTargetFieldMetadataIdOrThrow({
    workspaceId,
    relationFieldMetadataId,
    fieldName,
  }: {
    workspaceId: string;
    relationFieldMetadataId: string;
    fieldName: string;
  }): Promise<string> {
    return this.resolveFieldMetadataIdOrThrow({
      workspaceId,
      objectMetadataId: await this.findRelationTargetObjectMetadataIdOrThrow({
        workspaceId,
        relationFieldMetadataId,
      }),
      fieldName,
    });
  }

  async resolveRelationScopeOrThrow({
    workspaceId,
    relationFieldMetadataId,
    relationScope,
  }: {
    workspaceId: string;
    relationFieldMetadataId: string;
    relationScope: SaveViewRelationScopeInput;
  }): Promise<ViewFieldRelationScopeInput> {
    const relatedObjectMetadataId =
      await this.findRelationTargetObjectMetadataIdOrThrow({
        workspaceId,
        relationFieldMetadataId,
      });
    const filterGroups = relationScope.filterGroups ?? [];
    const filterGroupIdByKey = new Map(
      filterGroups.map(({ id }) => [id, isValidUuid(id) ? id : v4()]),
    );
    const resolveFilterGroupKeyOrThrow = (key: string | undefined) => {
      if (!isDefined(key)) {
        return undefined;
      }

      const filterGroupId = filterGroupIdByKey.get(key);

      if (!isDefined(filterGroupId)) {
        throw new ViewException(
          `relationScope filter group "${key}" is not in its filterGroups`,
          ViewExceptionCode.INVALID_VIEW_DATA,
        );
      }

      return filterGroupId;
    };
    const resolveReferences = (reference: FieldWithRelationTargetReference) =>
      this.resolveViewFieldReferencesOrThrow({
        workspaceId,
        objectMetadataId: relatedObjectMetadataId,
        viewField: reference,
      });

    return {
      filters: await Promise.all(
        (relationScope.filters ?? []).map(async (filter) => ({
          id: v4(),
          ...(await resolveReferences(filter)),
          operand: filter.operand,
          value: filter.value,
          subFieldName: filter.subFieldName,
          filterGroupId: resolveFilterGroupKeyOrThrow(filter.filterGroupId),
        })),
      ),
      filterGroups: filterGroups.map((filterGroup) => ({
        id: filterGroupIdByKey.get(filterGroup.id) ?? filterGroup.id,
        logicalOperator: filterGroup.logicalOperator,
        parentFilterGroupId: resolveFilterGroupKeyOrThrow(
          filterGroup.parentFilterGroupId,
        ),
      })),
      sorts: await Promise.all(
        (relationScope.sorts ?? []).map(async (sort) => ({
          ...(await resolveReferences(sort)),
          direction: sort.direction,
          subFieldName: sort.subFieldName,
        })),
      ),
      limit: relationScope.limit,
      aggregateOperation: relationScope.aggregateOperation,
    };
  }

  async resolveViewFieldReferencesOrThrow({
    workspaceId,
    objectMetadataId,
    viewField,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    viewField: FieldWithRelationTargetReference;
  }): Promise<{
    fieldMetadataId: string;
    relationTargetFieldMetadataId?: string;
  }> {
    const fieldMetadataId = await this.getFieldMetadataIdOrThrow({
      workspaceId,
      objectMetadataId,
      reference: viewField,
    });

    if (
      isDefined(viewField.relationTargetFieldMetadataId) ||
      !isDefined(viewField.relationTargetFieldName)
    ) {
      return {
        fieldMetadataId,
        relationTargetFieldMetadataId: viewField.relationTargetFieldMetadataId,
      };
    }

    return {
      fieldMetadataId,
      relationTargetFieldMetadataId:
        await this.resolveRelationTargetFieldMetadataIdOrThrow({
          workspaceId,
          relationFieldMetadataId: fieldMetadataId,
          fieldName: viewField.relationTargetFieldName,
        }),
    };
  }

  async getFieldMetadataIdOrThrow({
    workspaceId,
    objectMetadataId,
    reference,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    reference: FieldReference;
  }): Promise<string> {
    if (isDefined(reference.fieldMetadataId)) {
      return reference.fieldMetadataId;
    }

    if (isDefined(reference.fieldName)) {
      return this.resolveFieldMetadataIdOrThrow({
        workspaceId,
        objectMetadataId,
        fieldName: reference.fieldName,
      });
    }

    throw new ViewException(
      'Each field, filter, and sort entry must provide either fieldName or fieldMetadataId.',
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  async resolveSaveViewIdentifiersOrThrow({
    input,
    existingView,
    workspaceId,
  }: {
    input: {
      objectName?: string;
      type?: ViewType;
      mainGroupByFieldName?: string | null;
      kanbanAggregateOperationFieldName?: string | null;
      calendarLayout?: ViewCalendarLayout;
      calendarFieldName?: string;
      calendarEndFieldName?: string | null;
    };
    existingView?: Pick<
      ViewDTO,
      | 'id'
      | 'objectMetadataId'
      | 'type'
      | 'mainGroupByFieldMetadataId'
      | 'calendarFieldMetadataId'
      | 'calendarLayout'
    >;
    workspaceId: string;
  }): Promise<SaveViewIdentifiers> {
    const objectMetadataId = isDefined(existingView)
      ? existingView.objectMetadataId
      : await this.resolveObjectMetadataIdOrThrow({
          workspaceId,
          objectName: this.getObjectNameForCreationOrThrow(input.objectName),
        });
    const nextType = input.type ?? existingView?.type;
    const hasGroupByField =
      input.mainGroupByFieldName === undefined
        ? isDefined(existingView?.mainGroupByFieldMetadataId)
        : isDefined(input.mainGroupByFieldName);

    const isChangingTypeOrGrouping =
      isDefined(input.type) || input.mainGroupByFieldName !== undefined;

    if (
      nextType === ViewType.KANBAN &&
      !hasGroupByField &&
      isChangingTypeOrGrouping
    ) {
      throw new ViewException(
        'KANBAN views require mainGroupByFieldName: a SELECT field (e.g. "stage") or a many-to-one relation (e.g. "company").',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    if (
      input.type === ViewType.CALENDAR &&
      !isDefined(input.calendarFieldName) &&
      !isDefined(existingView?.calendarFieldMetadataId)
    ) {
      throw new ViewException(
        'CALENDAR views require calendarFieldName (a DATE or DATE_TIME field name).',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    if (
      input.type === ViewType.CALENDAR &&
      !isDefined(input.calendarLayout) &&
      !isDefined(existingView?.calendarLayout)
    ) {
      throw new ViewException(
        'CALENDAR views require calendarLayout. Provide one of: "DAY", "WEEK", "MONTH".',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    const mainGroupByFieldMetadataId = await resolveNullableName({
      name: input.mainGroupByFieldName,
      resolve: (fieldName) =>
        this.resolveGroupByFieldMetadataIdOrThrow({
          workspaceId,
          objectMetadataId,
          fieldName,
          viewType: nextType ?? ViewType.TABLE,
        }),
    });

    const kanbanAggregateOperationFieldMetadataId = await resolveNullableName({
      name: input.kanbanAggregateOperationFieldName,
      resolve: (fieldName) =>
        this.resolveFieldMetadataIdOrThrow({
          workspaceId,
          objectMetadataId,
          fieldName,
        }),
    });

    const calendarFieldMetadataId = isDefined(input.calendarFieldName)
      ? await this.resolveCalendarFieldMetadataIdOrThrow({
          workspaceId,
          objectMetadataId,
          fieldName: input.calendarFieldName,
        })
      : undefined;

    const calendarEndFieldMetadataId = await resolveNullableName({
      name: input.calendarEndFieldName,
      resolve: (fieldName) =>
        this.resolveCalendarFieldMetadataIdOrThrow({
          workspaceId,
          objectMetadataId,
          fieldName,
        }),
    });

    return {
      existingViewId: existingView?.id,
      objectMetadataId,
      mainGroupByFieldMetadataId,
      kanbanAggregateOperationFieldMetadataId,
      calendarFieldMetadataId,
      calendarEndFieldMetadataId,
    };
  }

  private getObjectNameForCreationOrThrow(objectName: string | undefined) {
    if (!isDefined(objectName)) {
      throw new ViewException(
        'objectName is required when creating a view (no id provided).',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return objectName;
  }
}
