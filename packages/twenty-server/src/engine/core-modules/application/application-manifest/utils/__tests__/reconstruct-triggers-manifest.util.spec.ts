import {
  type AgentManifest,
  type AgentTriggerManifest,
  getAgentTriggerUniversalIdentifier,
  type LogicFunctionManifest,
  type LogicFunctionTriggerManifest,
  type Manifest,
} from 'twenty-shared/application';
import { FieldMetadataType, HTTPMethod } from 'twenty-shared/types';

import { fromLogicFunctionManifestToUniversalFlatLogicFunction } from 'src/engine/core-modules/application/application-manifest/converters/from-logic-function-manifest-to-universal-flat-logic-function.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { fromAgentManifestToUniversalFlatAgent } from 'src/engine/core-modules/application/utils/from-agent-manifest-to-universal-flat-agent.util';
import { buildFlatTriggerMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/build-flat-trigger-maps.test-util';
import { listResolvableTriggerManifests } from 'src/engine/core-modules/application/application-manifest/utils/list-resolvable-trigger-manifests.util';
import { reconstructLogicFunctionSingleTriggerSettings } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-logic-function-single-trigger-settings.util';
import { reconstructTriggersManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-triggers-manifest.util';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const APPLICATION = '10000000-0000-4000-8000-000000000001';
const LOGIC_FUNCTION = '20000000-0000-4000-8000-000000000001';
const AGENT = '30000000-0000-4000-8000-000000000001';
const EVENT = '40000000-0000-4000-8000-000000000001';
const TRIGGER = '50000000-0000-4000-8000-000000000001';
const COMPANY = '60000000-0000-4000-8000-000000000001';
const NOW = '2026-12-01T00:00:00.000Z';
const HEADCOUNT = '70000000-0000-4000-8000-000000000001';

const LOGIC_FUNCTION_MANIFEST: LogicFunctionManifest = {
  universalIdentifier: LOGIC_FUNCTION,
  name: 'Sync',
  sourceHandlerPath: 'src/sync.ts',
  builtHandlerPath: 'src/sync.mjs',
  builtHandlerChecksum: 'checksum',
  handlerName: 'handler',
};

const AGENT_MANIFEST: AgentManifest = {
  universalIdentifier: AGENT,
  name: 'scorer',
  label: 'Scorer',
  prompt: 'Score.',
};

const buildMaps = () => {
  const maps = createEmptyAllFlatEntityMaps();

  addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
    flatEntity: getFlatObjectMetadataMock({
      id: 'company-id',
      universalIdentifier: COMPANY,
      nameSingular: 'company',
      fieldIds: ['headcount-id'],
    }),
    flatEntityMapsToMutate: maps.flatObjectMetadataMaps,
  });
  addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
    flatEntity: getFlatFieldMetadataMock({
      id: 'headcount-id',
      universalIdentifier: HEADCOUNT,
      objectMetadataId: 'company-id',
      objectMetadataUniversalIdentifier: COMPANY,
      type: FieldMetadataType.NUMBER,
      name: 'headcount',
    }),
    flatEntityMapsToMutate: maps.flatFieldMetadataMaps,
  });
  addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
    flatEntity: {
      ...fromAgentManifestToUniversalFlatAgent({
        agentManifest: AGENT_MANIFEST,
        applicationUniversalIdentifier: APPLICATION,
        now: NOW,
      }),
      id: 'agent-id',
      workspaceId: 'workspace-id',
      applicationId: 'application-id',
      navigationMenuItemIds: [],
    },
    flatEntityMapsToMutate: maps.flatAgentMaps,
  });
  addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
    flatEntity: {
      ...fromLogicFunctionManifestToUniversalFlatLogicFunction({
        logicFunctionManifest: LOGIC_FUNCTION_MANIFEST,
        applicationUniversalIdentifier: APPLICATION,
        applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
        connectionFlowLogicFunctionUniversalIdentifiers: new Set(),
        now: NOW,
      }),
      id: 'logic-function-id',
      workspaceId: 'workspace-id',
      applicationId: 'application-id',
    },
    flatEntityMapsToMutate: maps.flatLogicFunctionMaps,
  });

  return maps;
};

const syncThenExport = ({
  manifest,
  exportedAgents = [AGENT_MANIFEST],
}: {
  manifest: Partial<Pick<Manifest, 'logicFunctions' | 'agents'>>;
  exportedAgents?: AgentManifest[];
}) => {
  const maps = buildMaps();
  const syncedMaps = {
    ...maps,
    flatTriggerMaps: buildFlatTriggerMaps({
      manifest,
      applicationUniversalIdentifier: APPLICATION,
      allFlatEntityMaps: maps,
      declaredEventUniversalIdentifiers: new Set([EVENT]),
    }),
  };

  return reconstructTriggersManifest({
    applicationAllFlatEntityMaps: syncedMaps,
    allFlatEntityMaps: syncedMaps,
    exportedLogicFunctions: [
      {
        ...LOGIC_FUNCTION_MANIFEST,
        ...reconstructLogicFunctionSingleTriggerSettings({
          logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
          ...syncedMaps,
        }),
      },
    ],
    exportedAgents,
    exportedObjectUniversalIdentifiers: new Set([COMPANY]),
    exportedEventUniversalIdentifiers: new Set([EVENT]),
  });
};

const withLogicFunctionTriggers = (
  ...triggers: LogicFunctionTriggerManifest[]
): LogicFunctionManifest => ({ ...LOGIC_FUNCTION_MANIFEST, triggers });

const withAgentTriggers = (
  ...triggers: AgentTriggerManifest[]
): AgentManifest => ({ ...AGENT_MANIFEST, triggers });

const EXPORTED = expect.objectContaining({
  universalIdentifier: TRIGGER,
  status: ApplicationExportCoverageStatus.EXPORTED,
});

describe('reconstructTriggersManifest', () => {
  it.each<[string, AgentTriggerManifest]>([
    [
      'a paused schedule with its instructions',
      {
        universalIdentifier: TRIGGER,
        instructions: 'Rescore stale leads',
        conversation: { scope: 'TRIGGER' },
        type: 'CRON',
        settings: { pattern: '0 9 * * 1', spreadMs: 120_000 },
        isActive: false,
      },
    ],
    [
      'an application event with a condition',
      {
        universalIdentifier: TRIGGER,
        type: 'EVENT',
        settings: {
          on: 'appEvent',
          eventUniversalIdentifier: EVENT,
          condition: 'isDefined(event.userId)',
        },
      },
    ],
  ])('should export %s in the agent declaring it', (_, trigger) => {
    const agent = withAgentTriggers(trigger);
    const { agents, coverage } = syncThenExport({
      manifest: { agents: [agent] },
    });

    expect(agents).toEqual([agent]);
    expect(coverage).toEqual([EXPORTED]);
  });

  it.each<[string, LogicFunctionTriggerManifest]>([
    [
      'a record event',
      {
        universalIdentifier: TRIGGER,
        type: 'EVENT',
        settings: {
          on: 'recordEvent',
          objectUniversalIdentifier: COMPANY,
          action: 'updated',
          watchedFieldUniversalIdentifiers: [HEADCOUNT],
          condition: 'headcount > 100',
          batchMode: true,
        },
      },
    ],
    [
      'a route answering several methods',
      {
        universalIdentifier: TRIGGER,
        type: 'ROUTE',
        settings: {
          path: '/orders/:id',
          httpMethods: [HTTPMethod.GET, HTTPMethod.POST],
          isAuthRequired: true,
          forwardedRequestHeaders: ['x-signature'],
        },
      },
    ],
  ])('should export %s in the logic function declaring it', (_, trigger) => {
    const logicFunction = withLogicFunctionTriggers(trigger);
    const { logicFunctions, coverage } = syncThenExport({
      manifest: { logicFunctions: [logicFunction] },
    });

    expect(logicFunctions).toEqual([logicFunction]);
    expect(coverage).toEqual([EXPORTED]);
  });

  it('should export the single settings of a logic function next to its triggers', () => {
    const logicFunction: LogicFunctionManifest = {
      ...withLogicFunctionTriggers({
        universalIdentifier: TRIGGER,
        type: 'CRON',
        settings: { pattern: '0 18 * * 5' },
      }),
      cronTriggerSettings: { pattern: '0 9 * * 1' },
      httpRouteTriggerSettings: {
        path: '/sync',
        httpMethod: HTTPMethod.POST,
        isAuthRequired: false,
      },
    };
    const { logicFunctions, coverage } = syncThenExport({
      manifest: { logicFunctions: [logicFunction] },
    });

    expect(logicFunctions).toEqual([logicFunction]);
    expect(coverage.map(({ status }) => status)).toEqual([
      ApplicationExportCoverageStatus.EXPORTED,
      ApplicationExportCoverageStatus.EXPORTED,
      ApplicationExportCoverageStatus.EXPORTED,
    ]);
  });

  it('should not create a trigger for a legacy event name this workspace has no object for', () => {
    const { coverage } = syncThenExport({
      manifest: {
        logicFunctions: [
          {
            ...LOGIC_FUNCTION_MANIFEST,
            databaseEventTriggerSettings: { eventName: 'invoice.created' },
          },
        ],
      },
    });

    expect(coverage).toEqual([]);
  });

  it('should report a trigger whose agent is not exported', () => {
    const { agents, coverage } = syncThenExport({
      manifest: {
        agents: [
          withAgentTriggers({
            universalIdentifier: TRIGGER,
            type: 'CRON',
            settings: { pattern: '0 9 * * 1' },
          }),
        ],
      },
      exportedAgents: [],
    });

    expect(agents).toEqual([]);
    expect(coverage).toEqual([
      expect.objectContaining({
        universalIdentifier: TRIGGER,
        status: ApplicationExportCoverageStatus.UNSUPPORTED,
      }),
    ]);
  });
});

describe('listResolvableTriggerManifests', () => {
  const agent = withAgentTriggers({
    universalIdentifier: TRIGGER,
    type: 'CRON',
    settings: { pattern: '0 9 * * 1' },
  });
  const derivedIdentifier = getAgentTriggerUniversalIdentifier({
    applicationUniversalIdentifier: APPLICATION,
    agentUniversalIdentifier: AGENT,
    agentTriggerId: TRIGGER,
  });

  it('should keep the derived identifier of an agent trigger that already has one', () => {
    const existingFlatTriggerMaps = buildFlatTriggerMaps({
      manifest: {
        agents: [
          withAgentTriggers({
            universalIdentifier: derivedIdentifier,
            type: 'CRON',
            settings: { pattern: '0 9 * * 1' },
          }),
        ],
      },
      applicationUniversalIdentifier: APPLICATION,
    });
    const list = (flatTriggerMaps: typeof existingFlatTriggerMaps) =>
      listResolvableTriggerManifests({
        manifest: { agents: [agent] },
        applicationUniversalIdentifier: APPLICATION,
        existingFlatTriggerMaps: flatTriggerMaps,
      }).map(({ universalIdentifier }) => universalIdentifier);

    expect(list(existingFlatTriggerMaps)).toEqual([derivedIdentifier]);
    expect(list(createEmptyAllFlatEntityMaps().flatTriggerMaps)).toEqual([
      TRIGGER,
    ]);
  });
});
