import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type TriggerDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger.dto';
import { type TriggerDefinition } from 'src/engine/metadata-modules/trigger/tools/schemas/trigger-definition.schema';
import { throwInvalidTriggerInput } from 'src/engine/metadata-modules/trigger/utils/throw-invalid-trigger-input.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// Tools name objects and fields, where the API takes their ids
@Injectable()
export class TriggerToolDefinitionService {
  constructor(
    private readonly metadataReferenceResolverService: MetadataReferenceResolverService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async toTriggerSettingsOrThrow({
    definition: { type, ...settings },
    workspaceId,
  }: {
    definition: TriggerDefinition;
    workspaceId: string;
  }): Promise<
    Pick<TriggerDTO, 'type'> & { settings: Record<string, unknown> }
  > {
    if (!('objectName' in settings) && !('watchedFieldNames' in settings)) {
      return { type, settings };
    }

    const { objectName, watchedFieldNames = [], ...otherSettings } = settings;

    if (!isDefined(objectName)) {
      return watchedFieldNames.length > 0
        ? throwInvalidTriggerInput('watchedFieldNames needs an objectName')
        : { type, settings: otherSettings };
    }

    const metadataReferences =
      await this.metadataReferenceResolverService.load(workspaceId);
    const objectMetadataId = metadataReferences.objectIdOrThrow({
      name: objectName,
    });

    return {
      type,
      settings: {
        ...otherSettings,
        objectMetadataId,
        watchedFieldMetadataIds: watchedFieldNames.map((name) =>
          metadataReferences.fieldIdOrThrow({
            name,
            objectMetadataId,
            argumentName: 'watchedFieldNames',
          }),
        ),
      },
    };
  }

  async toTriggerSummaries({
    triggers,
    workspaceId,
  }: {
    triggers: TriggerDTO[];
    workspaceId: string;
  }) {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

    return triggers.map(({ type, settings, targetSettings, ...rest }) => {
      const trigger = {
        ...rest,
        ...(isDefined(targetSettings) && { agentRun: targetSettings }),
      };

      if (
        !('objectMetadataId' in settings) ||
        !isDefined(settings.objectMetadataId)
      ) {
        return { ...trigger, definition: { type, ...settings } };
      }

      const {
        objectMetadataId,
        watchedFieldMetadataIds = [],
        ...otherSettings
      } = settings;

      return {
        ...trigger,
        definition: {
          type,
          ...otherSettings,
          objectName: findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: objectMetadataId,
            flatEntityMaps: flatObjectMetadataMaps,
          })?.nameSingular,
          ...(watchedFieldMetadataIds.length > 0 && {
            watchedFieldNames: watchedFieldMetadataIds
              .map(
                (fieldMetadataId) =>
                  findFlatEntityByIdInFlatEntityMaps({
                    flatEntityId: fieldMetadataId,
                    flatEntityMaps: flatFieldMetadataMaps,
                  })?.name,
              )
              .filter(isDefined),
          }),
        },
      };
    });
  }

  async toTriggerSummary({
    trigger,
    workspaceId,
  }: {
    trigger: TriggerDTO;
    workspaceId: string;
  }) {
    const [summary] = await this.toTriggerSummaries({
      triggers: [trigger],
      workspaceId,
    });

    return summary;
  }
}
