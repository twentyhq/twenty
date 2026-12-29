import {
  type AgentManifest,
  type LogicFunctionManifest,
  type Manifest,
  type TriggerManifest,
} from 'twenty-shared/application';
import { FieldMetadataType, HTTPMethod } from 'twenty-shared/types';

import { fromLogicFunctionManifestToUniversalFlatLogicFunction } from 'src/engine/core-modules/application/application-manifest/converters/from-logic-function-manifest-to-universal-flat-logic-function.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { fromAgentManifestToUniversalFlatAgent } from 'src/engine/core-modules/application/utils/from-agent-manifest-to-universal-flat-agent.util';
import { buildFlatTriggerMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/build-flat-trigger-maps.test-util';
import { reconstructInlineLogicFunctionTriggers } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-inline-logic-function-triggers.util';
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
  exportedAgentUniversalIdentifiers = new Set([AGENT]),
}: {
  manifest: Partial<Pick<Manifest, 'logicFunctions' | 'agents' | 'triggers'>>;
  exportedAgentUniversalIdentifiers?: ReadonlySet<string>;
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
  const inlineTriggers = reconstructInlineLogicFunctionTriggers({
    logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
    ...syncedMaps,
  });

  return {
    inlineTriggers,
    ...reconstructTriggersManifest({
      applicationAllFlatEntityMaps: syncedMaps,
      allFlatEntityMaps: syncedMaps,
      exportedLogicFunctions: [
        { ...LOGIC_FUNCTION_MANIFEST, ...inlineTriggers },
      ],
      exportedObjectUniversalIdentifiers: new Set([COMPANY]),
      exportedAgentUniversalIdentifiers,
      exportedEventUniversalIdentifiers: new Set([EVENT]),
    }),
  };
};

const TRIGGERS: [string, TriggerManifest][] = [
  [
    'a schedule of an agent',
    {
      universalIdentifier: TRIGGER,
      agentUniversalIdentifier: AGENT,
      targetSettings: {
        instructions: 'Rescore stale leads',
        conversation: { scope: 'TRIGGER' },
      },
      type: 'CRON',
      settings: { pattern: '0 9 * * 1', spreadMs: 120_000 },
      isActive: false,
    },
  ],
  [
    'a record event of a logic function',
    {
      universalIdentifier: TRIGGER,
      logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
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
    'an application event with a condition',
    {
      universalIdentifier: TRIGGER,
      agentUniversalIdentifier: AGENT,
      type: 'EVENT',
      settings: {
        on: 'appEvent',
        eventUniversalIdentifier: EVENT,
        condition: 'isDefined(event.userId)',
      },
    },
  ],
  [
    'a route answering several methods',
    {
      universalIdentifier: TRIGGER,
      logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
      type: 'ROUTE',
      settings: {
        path: '/orders/:id',
        httpMethods: [HTTPMethod.GET, HTTPMethod.POST],
        isAuthRequired: true,
        forwardedRequestHeaders: ['x-signature'],
      },
    },
  ],
];

describe('reconstructTriggersManifest', () => {
  it.each(TRIGGERS)('should export %s as it was declared', (_, trigger) => {
    const { triggers, coverage } = syncThenExport({
      manifest: {
        logicFunctions: [LOGIC_FUNCTION_MANIFEST],
        triggers: [trigger],
      },
    });

    expect(triggers).toEqual([trigger]);
    expect(coverage).toEqual([
      expect.objectContaining({
        universalIdentifier: TRIGGER,
        status: ApplicationExportCoverageStatus.EXPORTED,
      }),
    ]);
  });

  it('should leave the triggers a logic function declares in its own source to that function', () => {
    const inlineSettings = {
      cronTriggerSettings: { pattern: '0 9 * * 1' },
      httpRouteTriggerSettings: {
        path: '/sync',
        httpMethod: HTTPMethod.POST,
        isAuthRequired: false,
      },
    };
    const { inlineTriggers, triggers, coverage } = syncThenExport({
      manifest: {
        logicFunctions: [{ ...LOGIC_FUNCTION_MANIFEST, ...inlineSettings }],
      },
    });

    expect(inlineTriggers).toEqual(inlineSettings);
    expect(triggers).toEqual([]);
    expect(coverage.map(({ status }) => status)).toEqual([
      ApplicationExportCoverageStatus.EXPORTED,
      ApplicationExportCoverageStatus.EXPORTED,
    ]);
  });

  it('should export a trigger an agent declares inline with the identifier its row has', () => {
    const { triggers } = syncThenExport({
      manifest: {
        logicFunctions: [],
        agents: [
          {
            ...AGENT_MANIFEST,
            triggers: [
              {
                universalIdentifier: TRIGGER,
                type: 'DATABASE_EVENT',
                settings: { eventName: 'company.created' },
              },
            ],
          },
        ],
      },
    });

    expect(triggers).toEqual([
      {
        universalIdentifier: expect.not.stringMatching(TRIGGER),
        agentUniversalIdentifier: AGENT,
        type: 'EVENT',
        settings: {
          on: 'recordEvent',
          objectUniversalIdentifier: COMPANY,
          action: 'created',
        },
      },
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

  it('should report a trigger whose target is not exported', () => {
    const [, trigger] = TRIGGERS[0];
    const { triggers, coverage } = syncThenExport({
      manifest: { logicFunctions: [], triggers: [trigger] },
      exportedAgentUniversalIdentifiers: new Set(),
    });

    expect(triggers).toEqual([]);
    expect(coverage).toEqual([
      expect.objectContaining({
        universalIdentifier: TRIGGER,
        status: ApplicationExportCoverageStatus.UNSUPPORTED,
      }),
    ]);
  });
});
