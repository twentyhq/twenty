import { collectLogicFunctionTriggers } from 'src/engine/core-modules/logic-function/logic-function-trigger/utils/collect-logic-function-triggers.util';

type LogicFunction = Parameters<
  typeof collectLogicFunctionTriggers
>[0]['byUniversalIdentifier'][string];

const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const CRON_TRIGGER_SETTINGS = { pattern: '0 9 * * 1' };
const DATABASE_EVENT_TRIGGER_SETTINGS = { eventName: 'person.created' };
const APP_EVENT_TRIGGER_SETTINGS = {
  eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
};

const buildLogicFunction = (
  overrides: Partial<NonNullable<LogicFunction>> & { id: string },
): NonNullable<LogicFunction> => ({
  universalIdentifier: `${overrides.id}-universal-identifier`,
  applicationId: APPLICATION_ID,
  deletedAt: null,
  retryLimit: null,
  cronTriggerSettings: null,
  databaseEventTriggerSettings: null,
  appEventTriggerSettings: null,
  ...overrides,
});

const collectTriggers = (logicFunctions: NonNullable<LogicFunction>[]) =>
  collectLogicFunctionTriggers({
    byUniversalIdentifier: Object.fromEntries(
      logicFunctions.map((logicFunction) => [
        logicFunction.universalIdentifier,
        logicFunction,
      ]),
    ),
  });

describe('collectLogicFunctionTriggers', () => {
  it('should collect one trigger per kind the logic function is configured with', () => {
    expect(
      collectTriggers([
        buildLogicFunction({
          id: 'everything',
          cronTriggerSettings: CRON_TRIGGER_SETTINGS,
          databaseEventTriggerSettings: DATABASE_EVENT_TRIGGER_SETTINGS,
          appEventTriggerSettings: APP_EVENT_TRIGGER_SETTINGS,
        }),
        buildLogicFunction({
          id: 'on-app-event',
          appEventTriggerSettings: APP_EVENT_TRIGGER_SETTINGS,
        }),
      ]).map(({ target, type, settings }) => ({
        logicFunctionId: target.logicFunctionId,
        type,
        settings,
      })),
    ).toEqual([
      {
        logicFunctionId: 'everything',
        type: 'CRON',
        settings: CRON_TRIGGER_SETTINGS,
      },
      {
        logicFunctionId: 'everything',
        type: 'DATABASE_EVENT',
        settings: DATABASE_EVENT_TRIGGER_SETTINGS,
      },
      {
        logicFunctionId: 'everything',
        type: 'APP_EVENT',
        settings: APP_EVENT_TRIGGER_SETTINGS,
      },
      {
        logicFunctionId: 'on-app-event',
        type: 'APP_EVENT',
        settings: APP_EVENT_TRIGGER_SETTINGS,
      },
    ]);
  });

  it('should say which logic function to run, for which application and with which retry limit', () => {
    expect(
      collectTriggers([
        buildLogicFunction({
          id: 'retried',
          retryLimit: 5,
          databaseEventTriggerSettings: DATABASE_EVENT_TRIGGER_SETTINGS,
        }),
        buildLogicFunction({
          id: 'default-retries',
          applicationId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          databaseEventTriggerSettings: DATABASE_EVENT_TRIGGER_SETTINGS,
        }),
      ]),
    ).toEqual([
      {
        universalIdentifier: 'retried-universal-identifier',
        applicationId: APPLICATION_ID,
        target: {
          type: 'LOGIC_FUNCTION',
          logicFunctionId: 'retried',
          logicFunctionUniversalIdentifier: 'retried-universal-identifier',
          retryLimit: 5,
        },
        type: 'DATABASE_EVENT',
        settings: DATABASE_EVENT_TRIGGER_SETTINGS,
      },
      {
        universalIdentifier: 'default-retries-universal-identifier',
        applicationId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        target: {
          type: 'LOGIC_FUNCTION',
          logicFunctionId: 'default-retries',
          logicFunctionUniversalIdentifier:
            'default-retries-universal-identifier',
          retryLimit: null,
        },
        type: 'DATABASE_EVENT',
        settings: DATABASE_EVENT_TRIGGER_SETTINGS,
      },
    ]);
  });

  it('should ignore deleted logic functions and those without any of these triggers', () => {
    expect(
      collectTriggers([
        buildLogicFunction({
          id: 'deleted',
          deletedAt: '2026-09-01T00:00:00.000Z',
          cronTriggerSettings: CRON_TRIGGER_SETTINGS,
          databaseEventTriggerSettings: DATABASE_EVENT_TRIGGER_SETTINGS,
          appEventTriggerSettings: APP_EVENT_TRIGGER_SETTINGS,
        }),
        buildLogicFunction({ id: 'httpRoute' }),
      ]),
    ).toEqual([]);
  });
});
