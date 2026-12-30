import {
  type AgentManifest,
  type AgentTriggerManifest,
  type LogicFunctionManifest,
  type LogicFunctionTriggerManifest,
  type Manifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatTriggerToAgentTriggerManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-trigger-to-agent-trigger-manifest.util';
import { fromFlatTriggerToLogicFunctionTriggerManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-trigger-to-logic-function-trigger-manifest.util';
import { fromResolvableTriggerManifestToUniversalFlatTrigger } from 'src/engine/core-modules/application/application-manifest/converters/from-resolvable-trigger-manifest-to-universal-flat-trigger.util';
import { type ApplicationExportCoverageEntry } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { buildDatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/utils/build-database-event-trigger-manifest-lookup.util';
import { buildExportedCoverageEntry } from 'src/engine/core-modules/application/application-manifest/utils/build-exported-coverage-entry.util';
import { canManifestExpressFlatEntity } from 'src/engine/core-modules/application/application-manifest/utils/can-manifest-express-flat-entity.util';
import { getUnreproducedPropertiesReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unreproduced-properties-reason.util';
import { getUnresolvableReferenceReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unresolvable-reference-reason.util';
import { isLogicFunctionSingleSettingTrigger } from 'src/engine/core-modules/application/application-manifest/utils/is-logic-function-single-setting-trigger.util';
import { listResolvableTriggerManifests } from 'src/engine/core-modules/application/application-manifest/utils/list-resolvable-trigger-manifests.util';
import { sortFlatEntitiesByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/sort-flat-entities-by-universal-identifier.util';
import { ApplicationException } from 'src/engine/core-modules/application/application.exception';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

const INEXPRESSIBLE_TRIGGER_REASON =
  'The trigger listens to an object or a field that no longer exists in this workspace.';

// Writes each trigger in the logic function or agent it runs
export const reconstructTriggersManifest = ({
  applicationAllFlatEntityMaps,
  allFlatEntityMaps,
  exportedLogicFunctions,
  exportedAgents,
  exportedObjectUniversalIdentifiers,
  exportedEventUniversalIdentifiers,
}: {
  applicationAllFlatEntityMaps: AllFlatEntityMaps;
  allFlatEntityMaps: AllFlatEntityMaps;
  exportedLogicFunctions: LogicFunctionManifest[];
  exportedAgents: AgentManifest[];
  exportedObjectUniversalIdentifiers: ReadonlySet<string>;
  exportedEventUniversalIdentifiers: ReadonlySet<string>;
}): {
  logicFunctions: LogicFunctionManifest[];
  agents: AgentManifest[];
  coverage: ApplicationExportCoverageEntry[];
} => {
  const triggersByLogicFunctionUniversalIdentifier = new Map<
    string,
    LogicFunctionTriggerManifest[]
  >();
  const triggersByAgentUniversalIdentifier = new Map<
    string,
    AgentTriggerManifest[]
  >();
  const coverage: ApplicationExportCoverageEntry[] = [];
  const exportedLogicFunctionUniversalIdentifiers = new Set(
    exportedLogicFunctions.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
  );
  const exportedAgentUniversalIdentifiers = new Set(
    exportedAgents.map(({ universalIdentifier }) => universalIdentifier),
  );
  const lookup = buildDatabaseEventTriggerManifestLookup({
    manifestFlatEntityMaps: applicationAllFlatEntityMaps,
    existingFlatEntityMaps: allFlatEntityMaps,
  });

  const getUnresolvableTriggerReferenceReason = (
    flatTrigger: FlatTrigger,
  ): string | undefined =>
    getUnresolvableReferenceReason({
      metadataName: 'trigger',
      referenceMetadataName: 'logicFunction',
      referenceUniversalIdentifier:
        flatTrigger.logicFunctionUniversalIdentifier,
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      resolvableReferenceUniversalIdentifiers:
        exportedLogicFunctionUniversalIdentifiers,
    }) ??
    getUnresolvableReferenceReason({
      metadataName: 'trigger',
      referenceMetadataName: 'agent',
      referenceUniversalIdentifier: flatTrigger.agentUniversalIdentifier,
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      resolvableReferenceUniversalIdentifiers:
        exportedAgentUniversalIdentifiers,
    }) ??
    getUnresolvableReferenceReason({
      metadataName: 'trigger',
      referenceMetadataName: 'objectMetadata',
      referenceUniversalIdentifier:
        'objectMetadataUniversalIdentifier' in flatTrigger.universalSettings
          ? (flatTrigger.universalSettings.objectMetadataUniversalIdentifier ??
            null)
          : null,
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      resolvableReferenceUniversalIdentifiers:
        exportedObjectUniversalIdentifiers,
    });

  // The sync resolves each definition again, so the reproduction does too
  const getUnreproducedReason = ({
    flatTrigger,
    manifest,
  }: {
    flatTrigger: FlatTrigger;
    manifest: Partial<Pick<Manifest, 'logicFunctions' | 'agents'>>;
  }): string | undefined => {
    const resolvableTriggerManifest = listResolvableTriggerManifests({
      manifest,
      applicationUniversalIdentifier:
        flatTrigger.applicationUniversalIdentifier,
      existingFlatTriggerMaps: applicationAllFlatEntityMaps.flatTriggerMaps,
    }).find(
      ({ universalIdentifier }) =>
        universalIdentifier === flatTrigger.universalIdentifier,
    );

    if (!isDefined(resolvableTriggerManifest)) {
      return INEXPRESSIBLE_TRIGGER_REASON;
    }

    try {
      const reproducedUniversalFlatEntity =
        fromResolvableTriggerManifestToUniversalFlatTrigger({
          triggerManifest: resolvableTriggerManifest,
          applicationUniversalIdentifier:
            flatTrigger.applicationUniversalIdentifier,
          now: flatTrigger.updatedAt,
          lookup,
          declaredEventUniversalIdentifiers: exportedEventUniversalIdentifiers,
        });

      return isDefined(reproducedUniversalFlatEntity)
        ? getUnreproducedPropertiesReason({
            metadataName: 'trigger',
            flatEntity: flatTrigger,
            reproducedUniversalFlatEntity,
          })
        : INEXPRESSIBLE_TRIGGER_REASON;
    } catch (error) {
      if (error instanceof ApplicationException) {
        return error.message;
      }

      throw error;
    }
  };

  for (const flatTrigger of sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatTriggerMaps,
  )) {
    if (
      !canManifestExpressFlatEntity({
        metadataName: 'trigger',
        flatEntity: flatTrigger,
      })
    ) {
      continue;
    }

    const { logicFunctionUniversalIdentifier, agentUniversalIdentifier } =
      flatTrigger;
    const logicFunctionTrigger =
      isDefined(logicFunctionUniversalIdentifier) &&
      !isLogicFunctionSingleSettingTrigger(flatTrigger)
        ? fromFlatTriggerToLogicFunctionTriggerManifest({
            flatTrigger,
            ...allFlatEntityMaps,
          })
        : undefined;
    const agentTrigger = isDefined(agentUniversalIdentifier)
      ? fromFlatTriggerToAgentTriggerManifest({
          flatTrigger,
          ...allFlatEntityMaps,
        })
      : undefined;
    const reason =
      getUnresolvableTriggerReferenceReason(flatTrigger) ??
      getUnreproducedReason({
        flatTrigger,
        manifest: {
          logicFunctions: exportedLogicFunctions
            .filter(
              ({ universalIdentifier }) =>
                universalIdentifier === logicFunctionUniversalIdentifier,
            )
            .map((logicFunction) => ({
              ...logicFunction,
              triggers: isDefined(logicFunctionTrigger)
                ? [logicFunctionTrigger]
                : [],
            })),
          agents: exportedAgents
            .filter(
              ({ universalIdentifier }) =>
                universalIdentifier === agentUniversalIdentifier,
            )
            .map((agent) => ({
              ...agent,
              triggers: isDefined(agentTrigger) ? [agentTrigger] : [],
            })),
        },
      });

    if (isDefined(reason)) {
      coverage.push({
        metadataName: 'trigger',
        universalIdentifier: flatTrigger.universalIdentifier,
        status: ApplicationExportCoverageStatus.UNSUPPORTED,
        reason,
      });
      continue;
    }

    coverage.push(
      buildExportedCoverageEntry({
        metadataName: 'trigger',
        flatEntity: flatTrigger,
      }),
    );

    if (
      isDefined(logicFunctionUniversalIdentifier) &&
      isDefined(logicFunctionTrigger)
    ) {
      triggersByLogicFunctionUniversalIdentifier.set(
        logicFunctionUniversalIdentifier,
        [
          ...(triggersByLogicFunctionUniversalIdentifier.get(
            logicFunctionUniversalIdentifier,
          ) ?? []),
          logicFunctionTrigger,
        ],
      );
    }

    if (isDefined(agentUniversalIdentifier) && isDefined(agentTrigger)) {
      triggersByAgentUniversalIdentifier.set(agentUniversalIdentifier, [
        ...(triggersByAgentUniversalIdentifier.get(agentUniversalIdentifier) ??
          []),
        agentTrigger,
      ]);
    }
  }

  return {
    logicFunctions: exportedLogicFunctions.map((logicFunction) => {
      const triggers = triggersByLogicFunctionUniversalIdentifier.get(
        logicFunction.universalIdentifier,
      );

      return isDefined(triggers)
        ? { ...logicFunction, triggers }
        : logicFunction;
    }),
    agents: exportedAgents.map((agent) => {
      const triggers = triggersByAgentUniversalIdentifier.get(
        agent.universalIdentifier,
      );

      return isDefined(triggers) ? { ...agent, triggers } : agent;
    }),
    coverage,
  };
};
