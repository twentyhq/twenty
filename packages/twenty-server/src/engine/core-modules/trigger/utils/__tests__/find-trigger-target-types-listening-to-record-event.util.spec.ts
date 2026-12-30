import { findTriggerTargetTypesListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/find-trigger-target-types-listening-to-record-event.util';

const PERSON_CREATED = {
  objectMetadataId: 'person-id',
  action: 'created' as const,
};

type FlatTriggerToMatch = NonNullable<
  Parameters<
    typeof findTriggerTargetTypesListeningToRecordEvent
  >[0]['flatTriggerMaps']['byUniversalIdentifier'][string]
>;

const buildFlatTrigger = (
  overrides: Partial<FlatTriggerToMatch>,
): FlatTriggerToMatch => ({
  type: 'DATABASE_EVENT',
  settings: PERSON_CREATED,
  isActive: true,
  logicFunctionId: null,
  agentId: null,
  workflowId: null,
  inboxThreadId: null,
  ...overrides,
});

const findTargetTypes = (flatTriggers: FlatTriggerToMatch[]) =>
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
        buildFlatTrigger({ inboxThreadId: 'thread-id' }),
        buildFlatTrigger({ logicFunctionId: 'other-logic-function-id' }),
      ]),
    ).toEqual(['LOGIC_FUNCTION', 'AGENT', 'CONVERSATION']);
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
