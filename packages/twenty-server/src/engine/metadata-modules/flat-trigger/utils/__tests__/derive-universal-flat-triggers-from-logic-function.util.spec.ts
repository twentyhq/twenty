import { COMPANION_TRIGGER_DEFAULT_PROPERTIES } from 'src/engine/metadata-modules/flat-trigger/constants/companion-trigger-default-properties.constant';
import {
  getLogicFunctionTriggerUniversalIdentifier,
  type TriggerType,
} from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';

import {
  APPLICATION,
  buildFlatTriggerDerivationLookup,
  COMPANY,
  FOREIGN_EVENT,
  OWN_EVENT,
} from 'src/engine/metadata-modules/flat-trigger/utils/__tests__/flat-trigger-derivation-lookup.fixture';
import { deriveUniversalFlatTriggersFromLogicFunction } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-logic-function.util';

const LOGIC_FUNCTION = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

type LogicFunction = Parameters<
  typeof deriveUniversalFlatTriggersFromLogicFunction
>[0]['universalFlatLogicFunction'];

const derive = (overrides: Partial<LogicFunction>) =>
  deriveUniversalFlatTriggersFromLogicFunction({
    universalFlatLogicFunction: {
      universalIdentifier: LOGIC_FUNCTION,
      applicationUniversalIdentifier: APPLICATION,
      deletedAt: null,
      cronTriggerSettings: null,
      databaseEventTriggerSettings: null,
      appEventTriggerSettings: null,
      httpRouteTriggerSettings: null,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
      ...overrides,
    },
    lookup: buildFlatTriggerDerivationLookup(),
  });

const identifierOf = (triggerType: TriggerType) =>
  getLogicFunctionTriggerUniversalIdentifier({
    applicationUniversalIdentifier: APPLICATION,
    logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
    triggerType,
  });

describe('deriveUniversalFlatTriggersFromLogicFunction', () => {
  it('derives no trigger from a function that declares none', () => {
    expect(derive({})).toEqual([]);
  });

  it('derives one trigger per kind, under identifiers that never change', () => {
    expect(
      derive({
        cronTriggerSettings: { pattern: '0 9 * * 1', spreadMs: 300000 },
        databaseEventTriggerSettings: { eventName: 'company.created' },
        appEventTriggerSettings: { eventUniversalIdentifier: OWN_EVENT },
      }),
    ).toEqual([
      {
        universalIdentifier: identifierOf('CRON'),
        applicationUniversalIdentifier: APPLICATION,
        type: 'CRON',
        universalSettings: { pattern: '0 9 * * 1', spreadMs: 300000 },
        isActive: true,
        logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
        agentUniversalIdentifier: null,
        workflowUniversalIdentifier: null,
        ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
        targetSettings: null,
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
      },
      expect.objectContaining({
        universalIdentifier: identifierOf('DATABASE_EVENT'),
        type: 'DATABASE_EVENT',
        universalSettings: {
          objectMetadataUniversalIdentifier: COMPANY,
          action: 'created',
        },
      }),
      expect.objectContaining({
        universalIdentifier: identifierOf('APP_EVENT'),
        type: 'APP_EVENT',
        universalSettings: { eventUniversalIdentifier: OWN_EVENT },
      }),
    ]);
  });

  it('derives no trigger from a pattern or a spread no cron accepts', () => {
    expect(
      derive({ cronTriggerSettings: { pattern: 'every monday' } }),
    ).toEqual([]);
    expect(
      derive({ cronTriggerSettings: { pattern: '0 9 * * 1', spreadMs: 1 } }),
    ).toEqual([]);
  });

  it('derives the route a function is called at', () => {
    expect(
      derive({
        httpRouteTriggerSettings: {
          path: '/orders/:id',
          httpMethod: HTTPMethod.POST,
          isAuthRequired: true,
          forwardedRequestHeaders: ['x-signature'],
        },
      }),
    ).toEqual([
      {
        universalIdentifier: identifierOf('ROUTE'),
        applicationUniversalIdentifier: APPLICATION,
        type: 'ROUTE',
        universalSettings: {
          path: '/orders/:id',
          httpMethods: ['POST'],
          isAuthRequired: true,
          forwardedRequestHeaders: ['x-signature'],
        },
        isActive: true,
        logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
        agentUniversalIdentifier: null,
        workflowUniversalIdentifier: null,
        ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
        targetSettings: null,
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
      },
    ]);
  });

  it.each(['orders', '/orders/:', ''])(
    'derives no trigger from the path %j, which no request matches',
    (path) => {
      expect(
        derive({
          httpRouteTriggerSettings: {
            path,
            httpMethod: HTTPMethod.GET,
            isAuthRequired: false,
          },
        }),
      ).toEqual([]);
    },
  );

  it('derives no trigger from a deleted function', () => {
    expect(
      derive({
        deletedAt: CREATED_AT,
        cronTriggerSettings: { pattern: '0 9 * * 1' },
      }),
    ).toEqual([]);
  });

  it('derives no trigger from a reference that resolves to nothing', () => {
    expect(
      derive({
        databaseEventTriggerSettings: { eventName: 'renamedObject.created' },
      }),
    ).toEqual([]);
    expect(
      derive({
        databaseEventTriggerSettings: {
          eventName: 'company.updated',
          updatedFields: ['deletedField'],
        },
      }),
    ).toEqual([]);
    expect(
      derive({
        appEventTriggerSettings: {
          eventUniversalIdentifier: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        },
      }),
    ).toEqual([]);
  });

  it('derives no trigger from the event of another application', () => {
    expect(
      derive({
        appEventTriggerSettings: { eventUniversalIdentifier: FOREIGN_EVENT },
      }),
    ).toEqual([]);
  });

  it('derives no trigger from a condition it cannot keep', () => {
    expect(
      derive({
        cronTriggerSettings: { pattern: '0 9 * * 1' },
        databaseEventTriggerSettings: {
          eventName: 'company.updated',
          condition: 'deletedField > 1',
        },
      }).map(({ type }) => type),
    ).toEqual(['CRON']);
  });
});
