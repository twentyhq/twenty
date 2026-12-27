import { findTriggerTargetTypesListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/find-trigger-target-types-listening-to-record-event.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

const PERSON_CREATED = { objectMetadataId: 'person-id', action: 'created' };

const buildFlatTrigger = (overrides: Partial<FlatTrigger>) =>
  ({
    type: 'DATABASE_EVENT',
    settings: PERSON_CREATED,
    isActive: true,
    logicFunctionId: null,
    agentId: null,
    workflowId: null,
    ...overrides,
  }) as FlatTrigger;

const findTargetTypes = (flatTriggers: FlatTrigger[]) =>
  findTriggerTargetTypesListeningToRecordEvent({
    flatTriggerMaps: {
      byUniversalIdentifier: Object.fromEntries(
        flatTriggers.map((flatTrigger, index) => [`${index}`, flatTrigger]),
      ),
    },
    recordEvent: PERSON_CREATED,
  });

describe('findTriggerTargetTypesListeningToRecordEvent', () => {
  it('should name the targets that have an active row listening to the event', () => {
    expect(
      findTargetTypes([
        buildFlatTrigger({ agentId: 'agent-id', settings: {} }),
        buildFlatTrigger({ logicFunctionId: 'logic-function-id' }),
        buildFlatTrigger({ logicFunctionId: 'other-logic-function-id' }),
      ]),
    ).toEqual(['LOGIC_FUNCTION', 'AGENT']);
  });

  it('should name workflows from their rows, like any other target', () => {
    expect(
      findTargetTypes([buildFlatTrigger({ workflowId: 'workflow-id' })]),
    ).toEqual(['WORKFLOW']);
  });

  it.each([
    ['paused', buildFlatTrigger({ agentId: 'agent-id', isActive: false })],
    [
      'listening to another object',
      buildFlatTrigger({
        agentId: 'agent-id',
        settings: { objectMetadataId: 'company-id' },
      }),
    ],
    [
      'of another type',
      buildFlatTrigger({
        agentId: 'agent-id',
        type: 'CRON',
        settings: { pattern: '* * * * *' },
      }),
    ],
    ['of no target', buildFlatTrigger({})],
  ])('should not name a target for a row that is %s', (_, flatTrigger) => {
    expect(findTargetTypes([flatTrigger])).toEqual([]);
  });
});
