import { StepLogicalOperator, ViewFilterOperand } from 'twenty-shared/types';

import { AutomatedTriggerType } from 'src/engine/core-modules/workflow/enums/automated-trigger-type.enum';
import { type CachedWorkflowAutomatedTrigger } from 'src/engine/core-modules/workflow/types/workflow-automated-trigger-maps.type';
import {
  type AutomatedTriggerSettings,
  type TriggerFilterSettings,
} from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';
import { collectWorkflowTriggers } from 'src/modules/workflow/workflow-trigger/utils/collect-workflow-triggers.util';

const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const FILTER: TriggerFilterSettings = {
  stepFilterGroups: [
    { id: 'filter-group-id', logicalOperator: StepLogicalOperator.AND },
  ],
  stepFilters: [
    {
      id: 'filter-id',
      type: 'string',
      stepOutputKey: '{{trigger.properties.after.name}}',
      operand: ViewFilterOperand.IS,
      value: 'Alice',
      stepFilterGroupId: 'filter-group-id',
    },
  ],
};

const buildCachedTrigger = (
  type: AutomatedTriggerType,
  settings: AutomatedTriggerSettings,
): CachedWorkflowAutomatedTrigger => ({
  workflowId: 'workflow-id',
  coreWorkflowVersionId: 'workflow-version-id',
  applicationId: APPLICATION_ID,
  type,
  settings,
});

const collectTriggersOf = (cachedTrigger: CachedWorkflowAutomatedTrigger) =>
  collectWorkflowTriggers({
    byWorkflowId: { [cachedTrigger.workflowId]: cachedTrigger },
  });

const EXPECTED_TRIGGER_BASE = {
  universalIdentifier: 'workflow-id',
  applicationId: APPLICATION_ID,
  target: {
    type: 'WORKFLOW',
    workflowId: 'workflow-id',
    coreWorkflowVersionId: 'workflow-version-id',
  },
};

describe('collectWorkflowTriggers', () => {
  it('should return no trigger for a workspace without automated workflows', () => {
    expect(collectWorkflowTriggers({ byWorkflowId: {} })).toEqual([]);
  });

  it('should collect a cron trigger with its pattern', () => {
    expect(
      collectTriggersOf(
        buildCachedTrigger(AutomatedTriggerType.CRON, {
          pattern: '0 * * * *',
        }),
      ),
    ).toEqual([
      {
        ...EXPECTED_TRIGGER_BASE,
        type: 'CRON',
        settings: { pattern: '0 * * * *' },
      },
    ]);
  });

  it('should collect a database event trigger watching its fields and keeping its filter', () => {
    expect(
      collectTriggersOf(
        buildCachedTrigger(AutomatedTriggerType.DATABASE_EVENT, {
          eventName: 'person.updated',
          fields: ['name', 'city'],
          filter: FILTER,
        }),
      ),
    ).toEqual([
      {
        ...EXPECTED_TRIGGER_BASE,
        type: 'DATABASE_EVENT',
        settings: {
          eventName: 'person.updated',
          updatedFields: ['name', 'city'],
          filter: FILTER,
        },
      },
    ]);
  });

  it('should collect a database event trigger that watches every field', () => {
    expect(
      collectTriggersOf(
        buildCachedTrigger(AutomatedTriggerType.DATABASE_EVENT, {
          eventName: 'person.created',
        }),
      ),
    ).toEqual([
      {
        ...EXPECTED_TRIGGER_BASE,
        type: 'DATABASE_EVENT',
        settings: {
          eventName: 'person.created',
          updatedFields: undefined,
          filter: undefined,
        },
      },
    ]);
  });

  it('should collect an app event trigger with its connection and filter', () => {
    expect(
      collectTriggersOf(
        buildCachedTrigger(AutomatedTriggerType.APP_EVENT, {
          eventUniversalIdentifier: 'event-universal-identifier',
          connectedAccountId: 'connected-account-id',
          filter: FILTER,
        }),
      ),
    ).toEqual([
      {
        ...EXPECTED_TRIGGER_BASE,
        type: 'APP_EVENT',
        settings: {
          eventUniversalIdentifier: 'event-universal-identifier',
          connectedAccountId: 'connected-account-id',
          filter: FILTER,
        },
      },
    ]);
  });

  it('should collect one trigger per workflow', () => {
    expect(
      collectWorkflowTriggers({
        byWorkflowId: {
          'workflow-id': buildCachedTrigger(AutomatedTriggerType.CRON, {
            pattern: '0 * * * *',
          }),
          'other-workflow-id': {
            ...buildCachedTrigger(AutomatedTriggerType.APP_EVENT, {
              eventUniversalIdentifier: 'event-universal-identifier',
            }),
            workflowId: 'other-workflow-id',
          },
        },
      }).map(({ universalIdentifier, type }) => ({
        universalIdentifier,
        type,
      })),
    ).toEqual([
      { universalIdentifier: 'workflow-id', type: 'CRON' },
      { universalIdentifier: 'other-workflow-id', type: 'APP_EVENT' },
    ]);
  });
});
