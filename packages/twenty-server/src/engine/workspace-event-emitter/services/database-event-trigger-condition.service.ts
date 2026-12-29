import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { type DatabaseEventTriggerSettings } from 'twenty-shared/application';
import {
  compositeTypeDefinitions,
  type StoredExpressionTree,
} from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In } from 'typeorm';

import type { ObjectRecordEvent } from 'twenty-shared/database-events';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { buildApplicationAuthContext } from 'src/engine/core-modules/auth/utils/build-application-auth-context.util';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { computeCompositeColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-column-name.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildValidationRuleFieldDescriptors } from 'src/engine/metadata-modules/validation-rule/utils/build-validation-rule-field-descriptors.util';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type FindDatabaseEventRelatedRecords } from 'src/engine/workspace-event-emitter/types/find-database-event-related-records.type';
import { findDatabaseEventWatchedFieldNames } from 'src/engine/workspace-event-emitter/utils/find-database-event-watched-field-names.util';
import { filterEventsMatchingDatabaseEventTrigger } from 'src/engine/workspace-event-emitter/utils/filter-events-matching-database-event-trigger.util';

@Injectable()
export class DatabaseEventTriggerConditionService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly recordFieldPermissionsReadService: RecordFieldPermissionsReadService,
  ) {}

  // A hidden field reads as null, which a condition can't tell from an empty one
  private async findFieldHiddenFromTrigger({
    workspaceId,
    application,
    agentId,
    memberAuthContext,
    objectMetadataId,
    fieldIds,
  }: {
    workspaceId: string;
    application: FlatApplication;
    agentId?: string;
    memberAuthContext?: UserWorkspaceAuthContext;
    objectMetadataId: string;
    fieldIds: string[];
  }): Promise<string | undefined> {
    const principals =
      await this.principalPermissionsReadService.resolvePermissionsPrincipals({
        authContext: memberAuthContext ?? {
          type: 'application',
          workspace: { id: workspaceId },
          application,
          agentId,
        },
      });
    const unreadableFieldIds =
      await this.recordFieldPermissionsReadService.findUnreadableFields({
        principals,
        objectMetadataId,
      });
    const unreadableFieldsSQLConditions =
      await this.recordFieldPermissionsReadService.buildUnreadableFieldsSQLConditions(
        { principals, objectMetadataId, tableAlias: 'relatedRecord' },
      );
    const hiddenFieldIds = new Set([
      ...unreadableFieldIds,
      ...unreadableFieldsSQLConditions.flatMap(
        ({ fieldMetadataIds }) => fieldMetadataIds,
      ),
    ]);

    return fieldIds.find((fieldId) => hiddenFieldIds.has(fieldId));
  }

  async filterMatchingEvents<TEvent extends ObjectRecordEvent>({
    workspaceId,
    objectMetadata,
    events,
    eventName,
    watchedFieldMetadataIds,
    conditionTree,
    application,
    agentId,
    memberAuthContext,
  }: {
    workspaceId: string;
    objectMetadata: FlatObjectMetadata;
    events: TEvent[];
    eventName: string;
    watchedFieldMetadataIds?: string[];
    conditionTree?: StoredExpressionTree;
    application: FlatApplication;
    agentId?: string;
    memberAuthContext?: UserWorkspaceAuthContext;
  }) {
    if (
      !isNonEmptyArray(watchedFieldMetadataIds) &&
      !isDefined(conditionTree)
    ) {
      return { events };
    }

    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
      ]);

    const watchedFields = isNonEmptyArray(watchedFieldMetadataIds)
      ? findDatabaseEventWatchedFieldNames({
          watchedFieldMetadataIds,
          objectMetadataId: objectMetadata.id,
          flatFieldMetadataMaps,
        })
      : [];

    if (!isDefined(watchedFields)) {
      return { events: [] };
    }

    return this.filterEventsMatchingWatchedFieldsAndCondition({
      workspaceId,
      objectMetadata,
      events,
      eventName,
      watchedFields,
      conditionTree,
      application,
      agentId,
      memberAuthContext,
    });
  }

  // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence. Legacy settings name their watched fields and may hold a condition as text
  async filterEventsMatchingLegacySettings<TEvent extends ObjectRecordEvent>({
    settings: { updatedFields, condition, conditionTree },
    ...eventsToFilter
  }: {
    settings: Pick<
      DatabaseEventTriggerSettings,
      'updatedFields' | 'condition' | 'conditionTree'
    >;
    workspaceId: string;
    objectMetadata: FlatObjectMetadata;
    events: TEvent[];
    eventName: string;
    application: FlatApplication;
    agentId?: string;
    memberAuthContext?: UserWorkspaceAuthContext;
  }) {
    return this.filterEventsMatchingWatchedFieldsAndCondition({
      ...eventsToFilter,
      watchedFields: updatedFields,
      condition,
      conditionTree,
    });
  }

  private async filterEventsMatchingWatchedFieldsAndCondition<
    TEvent extends ObjectRecordEvent,
  >({
    workspaceId,
    objectMetadata,
    events,
    eventName,
    watchedFields,
    condition,
    conditionTree,
    application,
    agentId,
    memberAuthContext,
  }: {
    workspaceId: string;
    objectMetadata: FlatObjectMetadata;
    events: TEvent[];
    eventName: string;
    watchedFields?: string[];
    condition?: string;
    conditionTree?: StoredExpressionTree;
    application: FlatApplication;
    agentId?: string;
    memberAuthContext?: UserWorkspaceAuthContext;
  }) {
    if (!isDefined(conditionTree) && !isNonEmptyString(condition)) {
      return filterEventsMatchingDatabaseEventTrigger({
        events,
        eventName,
        watchedFields,
        fields: [],
      });
    }

    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

    // Related records are read as the trigger's owner, so a condition sees no more than its handler could
    const findRelatedRecords: FindDatabaseEventRelatedRecords = async ({
      relationFieldName,
      recordIds,
      fieldNames,
    }) => {
      const relationField = objectMetadata.fieldIds
        .map((fieldId) =>
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: fieldId,
            flatEntityMaps: flatFieldMetadataMaps,
          }),
        )
        .find((field) => field?.name === relationFieldName);
      const targetObjectMetadata = isDefined(
        relationField?.relationTargetObjectMetadataId,
      )
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: relationField.relationTargetObjectMetadataId,
            flatEntityMaps: flatObjectMetadataMaps,
          })
        : undefined;
      const workspace = await this.coreEntityCacheService.get(
        'workspaceEntity',
        workspaceId,
      );

      if (!isDefined(targetObjectMetadata) || !isDefined(workspace)) {
        return {
          errorMessage: `Cannot read the records of "${relationFieldName}"`,
        };
      }

      const targetFields = targetObjectMetadata.fieldIds
        .map((fieldId) =>
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: fieldId,
            flatEntityMaps: flatFieldMetadataMaps,
          }),
        )
        .filter(isDefined)
        .filter((field) => fieldNames.includes(field.name));
      const hiddenFieldId = await this.findFieldHiddenFromTrigger({
        workspaceId,
        application,
        agentId,
        memberAuthContext,
        objectMetadataId: targetObjectMetadata.id,
        fieldIds: targetFields.map(({ id }) => id),
      });

      if (isDefined(hiddenFieldId)) {
        const hiddenFieldName = targetFields.find(
          ({ id }) => id === hiddenFieldId,
        )?.name;

        return {
          errorMessage: `The condition reads "${relationFieldName}.${hiddenFieldName}", which this trigger cannot always see`,
        };
      }

      const columnNames = targetFields.flatMap((field) => {
        const compositeType = compositeTypeDefinitions.get(field.type);

        return isDefined(compositeType)
          ? compositeType.properties.map((property) =>
              computeCompositeColumnName(field, property),
            )
          : [field.name];
      });

      const relatedRecords =
        await this.workspaceOrmManager.executeInWorkspaceContext(
          () =>
            this.workspaceOrmManager
              .getRepository(targetObjectMetadata.nameSingular)
              .find({
                where: { id: In(recordIds) },
                select: ['id', ...columnNames],
              }),
          memberAuthContext ??
            buildApplicationAuthContext({ workspace, application, agentId }),
        );

      return { relatedRecords };
    };

    return filterEventsMatchingDatabaseEventTrigger({
      events,
      eventName,
      watchedFields,
      condition,
      conditionTree,
      fields: buildValidationRuleFieldDescriptors({
        objectMetadataId: objectMetadata.id,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }),
      findRelatedRecords,
    });
  }
}
