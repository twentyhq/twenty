import { type AgentTrigger } from 'twenty-shared/application';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { fromAgentManifestToUniversalFlatAgent } from 'src/engine/core-modules/application/utils/from-agent-manifest-to-universal-flat-agent.util';
import { findLegacyTriggerTargetTypesListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/find-legacy-trigger-target-types-listening-to-record-event.util';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

const PERSON = getFlatObjectMetadataMock({
  id: 'person-id',
  universalIdentifier: 'person-universal-identifier',
  nameSingular: 'person',
});

const buildFlatLogicFunctionMaps = (eventNames: string[]) => ({
  byUniversalIdentifier: Object.fromEntries(
    eventNames.map((eventName, index) => [
      `logic-function-${index}`,
      {
        id: `logic-function-${index}`,
        universalIdentifier: `logic-function-${index}`,
        applicationId: 'application-id',
        deletedAt: null,
        retryLimit: null,
        cronTriggerSettings: null,
        databaseEventTriggerSettings: { eventName },
        appEventTriggerSettings: null,
      },
    ]),
  ),
});

const buildFlatAgentMaps = (eventNames: string[]) => {
  const triggers: AgentTrigger[] = eventNames.map((eventName, index) => ({
    id: `agent-trigger-${index}`,
    type: 'DATABASE_EVENT',
    isActive: true,
    instructions: null,
    settings: { eventName },
  }));
  const flatAgent: FlatAgent = {
    ...fromAgentManifestToUniversalFlatAgent({
      agentManifest: {
        universalIdentifier: 'agent-id',
        name: 'agent',
        label: 'Agent',
        prompt: 'Help the user.',
      },
      applicationUniversalIdentifier: 'application-universal-identifier',
      now: '2026-11-30T10:00:00.000Z',
    }),
    id: 'agent-id',
    workspaceId: 'workspace-id',
    applicationId: 'application-id',
    navigationMenuItemIds: [],
    isActive: true,
    overrides: null,
    triggers,
  };

  return addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: [flatAgent],
    flatEntityMaps: createEmptyAllFlatEntityMaps().flatAgentMaps,
  });
};

const findTargetTypes = ({
  logicFunctionEventNames = [],
  agentEventNames = [],
  eventName = 'person.created',
}: {
  logicFunctionEventNames?: string[];
  agentEventNames?: string[];
  eventName?: string;
}) =>
  findLegacyTriggerTargetTypesListeningToRecordEvent({
    flatLogicFunctionMaps: buildFlatLogicFunctionMaps(logicFunctionEventNames),
    flatAgentMaps: buildFlatAgentMaps(agentEventNames),
    workspaceEventBatch: { name: eventName, objectMetadata: PERSON },
  });

describe('findLegacyTriggerTargetTypesListeningToRecordEvent', () => {
  it('should name the targets storing a trigger that listens to the event', () => {
    expect(
      findTargetTypes({
        logicFunctionEventNames: ['company.created', 'person.*'],
        agentEventNames: ['*.created'],
      }),
    ).toEqual(['LOGIC_FUNCTION', 'AGENT']);
  });

  it('should not name a target storing no trigger that listens to the event', () => {
    expect(
      findTargetTypes({
        logicFunctionEventNames: ['company.created'],
        agentEventNames: ['person.updated'],
      }),
    ).toEqual([]);
  });

  it('should only give upserts to agents', () => {
    expect(
      findTargetTypes({
        logicFunctionEventNames: ['person.upserted'],
        agentEventNames: ['person.upserted'],
        eventName: 'person.upserted',
      }),
    ).toEqual(['AGENT']);
  });
});
