import {
  defineLogicFunction,
  type LogicFunctionTriggerManifest,
} from '@/sdk/define';
import { type LogicFunctionConfig } from '@/sdk/define/logic-functions/logic-function-config';

const mockHandler = async () => ({ success: true });

describe('defineLogicFunction', () => {
  const validRouteConfig = {
    universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
    name: 'Send Postcard',
    handler: mockHandler,
    httpRouteTriggerSettings: {
      universalIdentifier: 'c9f84c8d-b26d-40d1-95dd-4f834ae5a2c6',
      type: 'route',
      path: '/postcards/send',
      httpMethod: 'POST',
      isAuthRequired: true,
    },
  };

  it('should return the config when valid with route trigger', () => {
    const result = defineLogicFunction(validRouteConfig as any);

    expect(result.config).toEqual(validRouteConfig);
  });

  it('should accept cronTriggerSettings', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Daily Report',
      handler: mockHandler,
      cronTriggerSettings: {
        pattern: '0 9 * * *',
      },
    };

    const result = defineLogicFunction(config as any);

    expect(result.config.cronTriggerSettings?.pattern).toBeDefined();
  });

  it('should accept databaseEventTriggerSettings', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Contact Created',
      handler: mockHandler,
      databaseEventTriggerSettings: {
        eventName: 'contact.created',
      },
    };

    const result = defineLogicFunction(config as any);

    expect(result.config.databaseEventTriggerSettings).toEqual({
      eventName: 'contact.created',
    });
  });

  it('should accept eventTriggerSettings on every object', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Any Record Created',
      handler: mockHandler,
      eventTriggerSettings: { on: 'recordEvent', action: 'created' },
    });

    expect(result.success).toBe(true);
  });

  it('should accept an app event trigger', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Message Added',
      handler: mockHandler,
      eventTriggerSettings: {
        on: 'appEvent',
        eventUniversalIdentifier: '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      },
    });

    expect(result.success).toBe(true);
  });

  it('should error when an app event trigger does not name an event', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Message Added',
      handler: mockHandler,
      eventTriggerSettings: {
        on: 'appEvent',
        eventUniversalIdentifier: 'messageAdded',
      },
    });

    expect(result.errors).toEqual([
      'Event trigger eventUniversalIdentifier must be a valid UUID',
    ]);
  });

  it('should error when eventTriggerSettings does not set on', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Any Record Created',
      handler: mockHandler,
      eventTriggerSettings: JSON.parse('{"action":"created"}'),
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      "Event trigger settings must set on: 'recordEvent'",
    );
  });

  it('should point an object and action in databaseEventTriggerSettings to eventTriggerSettings', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Any Record Created',
      handler: mockHandler,
      databaseEventTriggerSettings: JSON.parse('{"action":"created"}'),
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      "Database event trigger: declare an object and an action with an EVENT trigger with on: 'recordEvent'",
    );
  });

  it('should error when both trigger settings are set', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Contact Created',
      handler: mockHandler,
      eventTriggerSettings: { on: 'recordEvent', action: 'created' },
      databaseEventTriggerSettings: { eventName: 'contact.created' },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Set eventTriggerSettings or databaseEventTriggerSettings, not both',
    );
  });

  it('should error when the database event trigger settings are not an object', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Record Updated',
      handler: mockHandler,
      databaseEventTriggerSettings: JSON.parse('"company.updated"'),
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Database event trigger settings must be an object',
    );
  });

  it('should error when the event trigger settings are not an object', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Record Updated',
      handler: mockHandler,
      eventTriggerSettings: JSON.parse('"recordEvent"'),
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Event trigger settings must be an object');
  });

  it('should error on trigger settings of the wrong type', () => {
    // Manifests are often plain JavaScript, so nothing typed these values
    const eventTriggerSettings = JSON.parse(
      '{"on":"recordEvent","action":"updated","objectUniversalIdentifier":"9d3a2f8e-5c1b-4e7a-8f6d-2b4c1a9e7d35","watchedFieldUniversalIdentifiers":"name","condition":true,"batchMode":"yes"}',
    );

    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Record Updated',
      handler: mockHandler,
      eventTriggerSettings,
    });

    expect(result.success).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        'Event trigger watchedFieldUniversalIdentifiers must be a list of valid UUIDs',
        'Event trigger condition must be text',
        'Event trigger batchMode must be true or false',
      ]),
    );
  });

  it('should error on an empty objectUniversalIdentifier', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Record Created',
      handler: mockHandler,
      eventTriggerSettings: {
        on: 'recordEvent',
        objectUniversalIdentifier: '',
        action: 'created',
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Event trigger objectUniversalIdentifier must be a valid UUID',
    );
  });

  it('should error when a condition has no object to read', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Any Record Created',
      handler: mockHandler,
      eventTriggerSettings: {
        on: 'recordEvent',
        action: 'created',
        condition: 'isDefined(name)',
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Event trigger needs an objectUniversalIdentifier to watch fields or check a condition',
    );
  });

  it('should accept databaseEventTriggerSettings with batchMode enabled', () => {
    const config: LogicFunctionConfig = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Contact Created',
      handler: mockHandler,
      databaseEventTriggerSettings: {
        eventName: 'contact.created',
        batchMode: true,
      },
    };

    const result = defineLogicFunction(config);

    expect(result.errors).toEqual([]);
    expect(result.config.databaseEventTriggerSettings?.batchMode).toBe(true);
  });

  it('should pass through optional fields', () => {
    const config = {
      ...validRouteConfig,
      description: 'Send a postcard to a contact',
      timeoutSeconds: 30,
    };

    const result = defineLogicFunction(config as any);

    expect(result.config.description).toBe('Send a postcard to a contact');
    expect(result.config.timeoutSeconds).toBe(30);
  });

  it('should accept requiredPermissionFlagUniversalIdentifiers', () => {
    const result = defineLogicFunction({
      ...validRouteConfig,
      requiredPermissionFlagUniversalIdentifiers: [
        'f3a1c2d4-5b6e-4f70-8a91-b2c3d4e5f607',
      ],
    } as LogicFunctionConfig);

    expect(result.success).toBe(true);
  });

  it('should error when requiredPermissionFlagUniversalIdentifiers holds an empty identifier', () => {
    const result = defineLogicFunction({
      ...validRouteConfig,
      requiredPermissionFlagUniversalIdentifiers: [''],
    } as LogicFunctionConfig);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Logic function requiredPermissionFlagUniversalIdentifiers must be a list of permission flag universal identifiers',
    );
  });

  it('should return error when universalIdentifier is missing', () => {
    const config = {
      name: 'Send Postcard',
      handler: mockHandler,
      httpRouteTriggerSettings: validRouteConfig.httpRouteTriggerSettings,
    };
    const result = defineLogicFunction(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Logic function must have a universalIdentifier',
    );
  });

  it('should return error when handler is missing', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Send Postcard',
      httpRouteTriggerSettings: validRouteConfig.httpRouteTriggerSettings,
    };

    const result = defineLogicFunction(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Logic function must have a handler');
  });

  it('should return error when handler is not a function', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Send Postcard',
      handler: 'not-a-function',
      httpRouteTriggerSettings: validRouteConfig.httpRouteTriggerSettings,
    };

    const result = defineLogicFunction(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Logic function handler must be a function',
    );
  });

  it('should accept empty undefined', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Send Postcard',
      handler: mockHandler,
      httpRouteTriggerSettings: undefined,
    };

    const result = defineLogicFunction(config as any);

    expect(result.config.httpRouteTriggerSettings).toBeUndefined();
  });

  it('should accept missing trigger', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Send Postcard',
      handler: mockHandler,
    };

    const result = defineLogicFunction(config as any);

    expect(result.config.httpRouteTriggerSettings).toBeUndefined();
  });

  it('should return error when route trigger is missing path', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Send Postcard',
      handler: mockHandler,
      httpRouteTriggerSettings: {
        type: 'route',
        httpMethod: 'POST',
        isAuthRequired: true,
      },
    };

    const result = defineLogicFunction(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Route trigger must have a path');
  });

  it('should return error when route trigger is missing httpMethod', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Send Postcard',
      handler: mockHandler,
      httpRouteTriggerSettings: {
        type: 'route',
        path: '/postcards/send',
        isAuthRequired: true,
      },
    };

    const result = defineLogicFunction(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Route trigger must have an httpMethod');
  });

  it('should return error when cron trigger is missing pattern', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Daily Report',
      handler: mockHandler,
      cronTriggerSettings: {},
    };

    const result = defineLogicFunction(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Cron trigger must have a pattern');
  });

  it('should accept a cron trigger spreadMs', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Daily Report',
      handler: mockHandler,
      cronTriggerSettings: { pattern: '0 9 * * *', spreadMs: 60 * 60_000 },
    } as any);

    expect(result.success).toBe(true);
  });

  it.each([60_000, 24 * 60 * 60_000 + 1, 150_000.5])(
    'should return error when cron trigger spreadMs is %s',
    (spreadMs) => {
      const result = defineLogicFunction({
        universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
        name: 'Daily Report',
        handler: mockHandler,
        cronTriggerSettings: { pattern: '0 9 * * *', spreadMs },
      } as any);

      expect(result.success).toBe(false);
      expect(result.errors).toContain(
        'Cron trigger spreadMs must be an integer between 120000 and 86400000',
      );
    },
  );

  it('should return error when databaseEvent trigger has no eventName', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'On Contact Created',
      handler: mockHandler,
      databaseEventTriggerSettings: {},
    };

    const result = defineLogicFunction(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Database event trigger must have an eventName',
    );
  });

  it('accepts a serverRouteTriggerSettings resolver returning { workspaceId, targetLogicFunctionUniversalIdentifier }', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Resolve workspace from request',
      serverRouteTriggerSettings: { forwardedRequestHeaders: ['x-tenant'] },
      handler: async () => ({
        workspaceId: 'ws-1',
        targetLogicFunctionUniversalIdentifier: 'target-uid',
      }),
    });

    expect(result.success).toBe(true);
    expect(result.config.serverRouteTriggerSettings).toBeDefined();
  });

  it('accepts a serverRouteTriggerSettings resolver declaring GET and POST', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Answer the provider verification challenge',
      serverRouteTriggerSettings: { httpMethods: ['GET', 'POST'] },
      handler: async () => ({
        workspaceId: 'ws-1',
        targetLogicFunctionUniversalIdentifier: 'target-uid',
      }),
    });

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('rejects a serverRouteTriggerSettings resolver declaring a method the server route does not serve', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Unroutable method',
      serverRouteTriggerSettings: { httpMethods: ['PUT'] },
      handler: async () => ({
        workspaceId: 'ws-1',
        targetLogicFunctionUniversalIdentifier: 'target-uid',
      }),
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Server route trigger only supports the GET and POST http methods',
    );
  });

  it('compile-time rejects a serverRouteTriggerSettings resolver returning the wrong shape', () => {
    // @ts-expect-error — handler must return { workspaceId: string;
    // targetLogicFunctionUniversalIdentifier: string } when
    // `serverRouteTriggerSettings` is set.
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Bad resolver',
      serverRouteTriggerSettings: { forwardedRequestHeaders: [] },
      handler: async () => ({ notAWorkspaceId: 'oops' }),
    });

    expect(result.success).toBe(true);
  });

  it('compile-time rejects a serverRouteTriggerSettings resolver returning only workspaceId', () => {
    // @ts-expect-error — handler must also return
    // `targetLogicFunctionUniversalIdentifier`.
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'Resolver missing target',
      serverRouteTriggerSettings: { forwardedRequestHeaders: [] },
      handler: async () => ({ workspaceId: 'ws-1' }),
    });

    expect(result.success).toBe(true);
  });

  it('should accept an onJobFailure handler and a retryLimit', () => {
    const config = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      handler: mockHandler,
      onJobFailure: async () => {},
      retryLimit: 3,
    };

    expect(defineLogicFunction(config).config).toEqual(config);
  });

  it('should reject an onJobFailure that is not a function', () => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      handler: mockHandler,
      // @ts-expect-error a reference is not accepted, only a function
      onJobFailure: { universalIdentifier: 'not-a-function' },
    });

    expect(result.errors).toContain(
      'Logic function onJobFailure must be a function',
    );
  });

  it.each([-1, 1.5, 11])('should reject retryLimit %s', (retryLimit) => {
    const result = defineLogicFunction({
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      handler: mockHandler,
      retryLimit,
    });

    expect(result.errors).toContain(
      'Logic function retryLimit must be an integer between 0 and 10',
    );
  });

  describe('triggers', () => {
    const OBJECT = 'd7d36e10-2a8d-4c1b-9e50-8bfd6c3a1940';
    const TRIGGER = {
      universalIdentifier: 'a29ae15d-dd16-4b99-bb6c-079842da55ab',
      type: 'CRON' as const,
      settings: { pattern: '0 9 * * 1' },
    };
    const define = (triggers: LogicFunctionTriggerManifest[]) =>
      defineLogicFunction({
        universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
        name: 'Sync',
        handler: mockHandler,
        triggers,
      });

    it('should accept several triggers, of the same type or not', () => {
      const triggers: LogicFunctionTriggerManifest[] = [
        TRIGGER,
        {
          universalIdentifier: 'b7d36e10-2a8d-4c1b-9e50-8bfd6c3a1940',
          type: 'CRON',
          settings: { pattern: '0 18 * * 5' },
          isActive: false,
        },
        {
          universalIdentifier: 'c7d36e10-2a8d-4c1b-9e50-8bfd6c3a1940',
          type: 'EVENT',
          settings: { on: 'recordEvent', action: 'created' },
        },
        {
          universalIdentifier: 'c8d36e10-2a8d-4c1b-9e50-8bfd6c3a1940',
          type: 'EVENT',
          settings: {
            on: 'appEvent',
            eventUniversalIdentifier: OBJECT,
            condition: 'isDefined(event.userId)',
          },
        },
        {
          universalIdentifier: 'c9d36e10-2a8d-4c1b-9e50-8bfd6c3a1940',
          type: 'ROUTE',
          settings: {
            path: '/orders',
            httpMethods: ['GET', 'POST'],
            isAuthRequired: false,
          },
        },
      ];

      expect(define(triggers)).toMatchObject({
        success: true,
        errors: [],
        config: { triggers },
      });
    });

    it('should reject a pattern that never fires and a spread out of range', () => {
      expect(
        define([
          { ...TRIGGER, settings: { pattern: 'every day', spreadMs: 1 } },
        ]).errors,
      ).toEqual([
        "Logic function trigger pattern 'every day' is not a valid cron pattern",
        expect.stringContaining(
          'Logic function trigger spreadMs must be an integer between',
        ),
      ]);
    });

    it('should reject a route without a leading slash, a method or its authentication', () => {
      expect(
        define([
          {
            universalIdentifier: TRIGGER.universalIdentifier,
            type: 'ROUTE',
            settings: JSON.parse('{"path":"orders","httpMethods":[]}'),
          },
        ]).errors,
      ).toEqual([
        "Logic function trigger path must start with '/'",
        'Logic function trigger httpMethods must list at least one of: GET, POST, PUT, PATCH, DELETE',
        'Logic function trigger isAuthRequired must be true or false',
      ]);
    });

    it('should reject an unknown type and an invalid identifier', () => {
      expect(
        define([
          JSON.parse(
            '{"universalIdentifier":"nope","type":"ONCE","settings":{}}',
          ),
        ]).errors,
      ).toEqual([
        'Logic function trigger universalIdentifier must be a valid UUID',
        'Logic function trigger type must be one of: CRON, EVENT, ROUTE',
      ]);
    });

    it('should reject more than 20 triggers and reused identifiers', () => {
      expect(define(Array.from({ length: 21 }, () => TRIGGER)).errors).toEqual([
        'Logic function cannot have more than 20 triggers',
        'Logic function trigger universalIdentifiers must be unique',
      ]);
    });
  });

  describe('deprecated trigger settings', () => {
    const CONFIG = {
      universalIdentifier: 'e56d363b-0bdc-4d8a-a393-6f0d1c75bdcf',
      name: 'nightly-sweep',
      handler: () => ({}),
    };

    it('should accept them and name each one in a single warning', () => {
      const result = defineLogicFunction({
        ...CONFIG,
        cronTriggerSettings: { pattern: '0 3 * * *' },
        httpRouteTriggerSettings: {
          path: '/sweep',
          httpMethod: 'POST',
          isAuthRequired: true,
        },
      });

      expect(result.success).toBe(true);
      expect(result.warnings).toEqual([
        expect.stringContaining(
          'Logic function "nightly-sweep" uses deprecated properties: cronTriggerSettings, httpRouteTriggerSettings.',
        ),
      ]);
    });

    it('should not warn about the triggers list', () => {
      const result = defineLogicFunction({
        ...CONFIG,
        triggers: [
          {
            universalIdentifier: '5b0c8f3e-2a7d-4e1b-9c64-1f8a3d5e7b92',
            type: 'CRON',
            settings: { pattern: '0 3 * * *' },
          },
        ],
      });

      expect(result.warnings).toEqual([]);
    });
  });
});
