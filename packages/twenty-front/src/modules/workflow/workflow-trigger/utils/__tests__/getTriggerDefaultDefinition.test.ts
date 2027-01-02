import { COMMAND_MENU_DEFAULT_ICON } from '@/workflow/workflow-trigger/constants/CommandMenuDefaultIcon';
import { WORKFLOW_TRIGGER_DEFAULT_NAMES } from 'twenty-shared/workflow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { getTriggerDefaultDefinition } from '@/workflow/workflow-trigger/utils/getTriggerDefaultDefinition';

describe('getTriggerDefaultDefinition', () => {
  it('throws if the activeNonSystemObjectMetadataItems list is empty', () => {
    expect(() => {
      getTriggerDefaultDefinition({
        defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.created,
        type: 'DATABASE_EVENT',
        activeNonSystemObjectMetadataItems: [],
      });
    }).toThrow();
  });

  it('returns a valid configuration for DATABASE_EVENT trigger type creation', () => {
    expect(
      getTriggerDefaultDefinition({
        defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.created,
        type: 'DATABASE_EVENT',
        activeNonSystemObjectMetadataItems:
          getTestEnrichedObjectMetadataItemsMock(),
      }),
    ).toStrictEqual({
      type: 'DATABASE_EVENT',
      name: 'Record is created',
      settings: {
        eventName: `${getTestEnrichedObjectMetadataItemsMock()[0].nameSingular}.created`,
        outputSchema: {},
      },
    });
  });

  it('returns a valid configuration for DATABASE_EVENT trigger type update', () => {
    expect(
      getTriggerDefaultDefinition({
        defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.updated,
        type: 'DATABASE_EVENT',
        activeNonSystemObjectMetadataItems:
          getTestEnrichedObjectMetadataItemsMock(),
      }),
    ).toStrictEqual({
      type: 'DATABASE_EVENT',
      name: 'Record is updated',
      settings: {
        eventName: `${getTestEnrichedObjectMetadataItemsMock()[0].nameSingular}.updated`,
        outputSchema: {},
      },
    });
  });

  it('returns a valid configuration for DATABASE_EVENT trigger type deletion', () => {
    expect(
      getTriggerDefaultDefinition({
        defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.deleted,
        type: 'DATABASE_EVENT',
        activeNonSystemObjectMetadataItems:
          getTestEnrichedObjectMetadataItemsMock(),
      }),
    ).toStrictEqual({
      type: 'DATABASE_EVENT',
      name: 'Record is deleted',
      settings: {
        eventName: `${getTestEnrichedObjectMetadataItemsMock()[0].nameSingular}.deleted`,
        outputSchema: {},
      },
    });
  });

  it('returns a valid configuration for MANUAL trigger type', () => {
    expect(
      getTriggerDefaultDefinition({
        defaultLabel: 'Launch manually',
        type: 'MANUAL',
        activeNonSystemObjectMetadataItems:
          getTestEnrichedObjectMetadataItemsMock(),
      }),
    ).toStrictEqual({
      type: 'MANUAL',
      name: 'Launch manually',
      settings: {
        availability: {
          type: 'GLOBAL',
          locations: undefined,
        },
        outputSchema: {},
        icon: COMMAND_MENU_DEFAULT_ICON,
        isPinned: false,
        objectType: undefined,
      },
    });
  });

  it('returns a valid configuration for CRON trigger type', () => {
    expect(
      getTriggerDefaultDefinition({
        defaultLabel: 'On a schedule',
        type: 'CRON',
        activeNonSystemObjectMetadataItems:
          getTestEnrichedObjectMetadataItemsMock(),
      }),
    ).toStrictEqual({
      type: 'CRON',
      name: 'On a schedule',
      settings: {
        type: 'DAYS',
        schedule: { day: 1, hour: 0, minute: 0 },
        outputSchema: {},
      },
    });
  });

  it('returns a valid configuration for WEBHOOK trigger type', () => {
    expect(
      getTriggerDefaultDefinition({
        defaultLabel: 'Webhook',
        type: 'WEBHOOK',
        activeNonSystemObjectMetadataItems:
          getTestEnrichedObjectMetadataItemsMock(),
      }),
    ).toStrictEqual({
      type: 'WEBHOOK',
      name: 'Webhook',
      settings: {
        outputSchema: {},
        httpMethod: 'GET',
        authentication: null,
      },
    });
  });

  it('throws when providing an unknown trigger type', () => {
    expect(() => {
      getTriggerDefaultDefinition({
        defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.created,
        type: 'unknown' as any,
        activeNonSystemObjectMetadataItems:
          getTestEnrichedObjectMetadataItemsMock(),
      });
    }).toThrow('Unknown type: unknown');
  });
});
