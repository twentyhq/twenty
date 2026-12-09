import { Injectable } from '@nestjs/common';

import {
  FieldMetadataType,
  ViewCalendarLayout,
  ViewType,
} from 'twenty-shared/types';
import { isDefined, isFieldMetadataDateKind } from 'twenty-shared/utils';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getObjectMetadataIdByName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-object-metadata-id-by-name.util';
import { type ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { type ViewSettingsFieldMetadataIds } from 'src/engine/metadata-modules/view/tools/types/view-settings-field-metadata-ids.type';

type FieldReference = { fieldName?: string; fieldMetadataId?: string };

type ViewSettingsInput = {
  type?: ViewType;
  mainGroupByFieldName?: string;
  kanbanAggregateOperationFieldName?: string;
  calendarLayout?: ViewCalendarLayout;
  calendarFieldName?: string;
  calendarEndFieldName?: string;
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
        `Object "${objectName}" not found. Use get_object_metadata to list available objects.`,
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
        `Field "${fieldName}" not found on this object. Use get_field_metadata to list available fields.`,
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

    if (fieldMetadata.type !== FieldMetadataType.SELECT) {
      throw new ViewException(
        `Field "${fieldName}" has type "${fieldMetadata.type}" and cannot be used as a group-by field. Only SELECT fields are supported for grouping (board columns and table groups).`,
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

  async resolveRelationTargetFieldMetadataIdOrThrow({
    workspaceId,
    relationFieldMetadataId,
    fieldName,
  }: {
    workspaceId: string;
    relationFieldMetadataId: string;
    fieldName: string;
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
        'relationTargetFieldName needs a relation field.',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return this.resolveFieldMetadataIdOrThrow({
      workspaceId,
      objectMetadataId: relationTargetObjectMetadataId,
      fieldName,
    });
  }

  async resolveViewFieldReferencesOrThrow({
    workspaceId,
    objectMetadataId,
    viewField,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    viewField: FieldReference & {
      relationTargetFieldName?: string;
      relationTargetFieldMetadataId?: string;
    };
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

  async resolveUpdatedRelationTargetFieldMetadataIdOrThrow({
    workspaceId,
    viewFieldId,
    relationTargetFieldName,
    relationTargetFieldMetadataId,
  }: {
    workspaceId: string;
    viewFieldId: string;
    relationTargetFieldName?: string;
    relationTargetFieldMetadataId?: string | null;
  }): Promise<string | null | undefined> {
    if (
      relationTargetFieldMetadataId !== undefined ||
      !isDefined(relationTargetFieldName)
    ) {
      return relationTargetFieldMetadataId;
    }

    const { flatViewFieldMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFieldMaps'],
        },
      );

    const viewField = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: viewFieldId,
      flatEntityMaps: flatViewFieldMaps,
    });

    if (!isDefined(viewField)) {
      throw new ViewException(
        `View field ${viewFieldId} not found`,
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return this.resolveRelationTargetFieldMetadataIdOrThrow({
      workspaceId,
      relationFieldMetadataId: viewField.fieldMetadataId,
      fieldName: relationTargetFieldName,
    });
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

  async resolveViewSettingsFieldMetadataIdsOrThrow({
    workspaceId,
    objectMetadataId,
    settings,
    existingView,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    settings: ViewSettingsInput;
    existingView?: Pick<
      ViewDTO,
      | 'mainGroupByFieldMetadataId'
      | 'calendarFieldMetadataId'
      | 'calendarLayout'
    >;
  }): Promise<ViewSettingsFieldMetadataIds> {
    const resolveIfDefined = ({
      fieldName,
      resolve,
    }: {
      fieldName: string | undefined;
      resolve: (args: {
        workspaceId: string;
        objectMetadataId: string;
        fieldName: string;
      }) => Promise<string>;
    }): Promise<string | undefined> =>
      isDefined(fieldName)
        ? resolve({ workspaceId, objectMetadataId, fieldName })
        : Promise.resolve(undefined);

    const [
      mainGroupByFieldMetadataId,
      kanbanAggregateOperationFieldMetadataId,
      calendarFieldMetadataId,
      calendarEndFieldMetadataId,
    ] = await Promise.all([
      resolveIfDefined({
        fieldName: settings.mainGroupByFieldName,
        resolve: (args) => this.resolveGroupByFieldMetadataIdOrThrow(args),
      }),
      resolveIfDefined({
        fieldName: settings.kanbanAggregateOperationFieldName,
        resolve: (args) => this.resolveFieldMetadataIdOrThrow(args),
      }),
      resolveIfDefined({
        fieldName: settings.calendarFieldName,
        resolve: (args) => this.resolveCalendarFieldMetadataIdOrThrow(args),
      }),
      resolveIfDefined({
        fieldName: settings.calendarEndFieldName,
        resolve: (args) => this.resolveCalendarFieldMetadataIdOrThrow(args),
      }),
    ]);

    // Only a call that sets the type is checked, so a saved view never blocks unrelated edits
    const { type } = settings;

    if (
      type === ViewType.KANBAN &&
      !isDefined(
        mainGroupByFieldMetadataId ?? existingView?.mainGroupByFieldMetadataId,
      )
    ) {
      throw new ViewException(
        'KANBAN views require mainGroupByFieldName. Provide a SELECT field name (e.g. "stage").',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    if (
      type === ViewType.CALENDAR &&
      !isDefined(
        calendarFieldMetadataId ?? existingView?.calendarFieldMetadataId,
      )
    ) {
      throw new ViewException(
        'CALENDAR views require calendarFieldName (a DATE or DATE_TIME field name).',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    if (
      type === ViewType.CALENDAR &&
      !isDefined(settings.calendarLayout ?? existingView?.calendarLayout)
    ) {
      throw new ViewException(
        'CALENDAR views require calendarLayout. Provide one of: "DAY", "WEEK", "MONTH".',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return {
      mainGroupByFieldMetadataId,
      kanbanAggregateOperationFieldMetadataId,
      calendarFieldMetadataId,
      calendarEndFieldMetadataId,
    };
  }
}
