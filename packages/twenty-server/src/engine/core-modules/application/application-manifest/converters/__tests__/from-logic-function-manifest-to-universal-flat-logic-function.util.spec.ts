import { type LogicFunctionManifest } from 'twenty-shared/application';

import { fromLogicFunctionManifestToUniversalFlatLogicFunction } from 'src/engine/core-modules/application/application-manifest/converters/from-logic-function-manifest-to-universal-flat-logic-function.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { CONNECTION_FLOW_LOGIC_FUNCTION_TIMEOUT_SECONDS } from 'src/engine/core-modules/application/connection-provider/constants/connection-flow-logic-function-timeout-seconds.constant';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

describe('fromLogicFunctionManifestToUniversalFlatLogicFunction', () => {
  const now = '2026-01-01T00:00:00.000Z';
  const applicationUniversalIdentifier = 'app-uuid-1';
  const logicFunctionUniversalIdentifier = 'fn-uuid-1';

  const buildLogicFunctionManifest = (
    overrides: Partial<LogicFunctionManifest> = {},
  ): LogicFunctionManifest => ({
    universalIdentifier: logicFunctionUniversalIdentifier,
    name: 'My Function',
    handlerName: 'handler',
    sourceHandlerPath: 'src/my-function.ts',
    builtHandlerPath: 'dist/my-function.mjs',
    builtHandlerChecksum: 'checksum-1',
    ...overrides,
  });

  const emptyFlatLogicFunctionMaps =
    createEmptyFlatEntityMaps() as AllFlatEntityMaps['flatLogicFunctionMaps'];

  const buildFlatLogicFunctionMaps = (
    executionMode: LogicFunctionExecutionMode,
  ): AllFlatEntityMaps['flatLogicFunctionMaps'] =>
    ({
      ...emptyFlatLogicFunctionMaps,
      byUniversalIdentifier: {
        [logicFunctionUniversalIdentifier]: {
          universalIdentifier: logicFunctionUniversalIdentifier,
          executionMode,
        } as FlatLogicFunction,
      },
    }) as AllFlatEntityMaps['flatLogicFunctionMaps'];

  const convert = ({
    logicFunctionManifest = buildLogicFunctionManifest(),
    applicationSourceType,
    logicFunctionExecutionMode,
    existingFlatLogicFunctionMaps = emptyFlatLogicFunctionMaps,
    connectionFlowLogicFunctionUniversalIdentifiers = new Set<string>(),
  }: {
    logicFunctionManifest?: LogicFunctionManifest;
    applicationSourceType: ApplicationRegistrationSourceType;
    logicFunctionExecutionMode?: LogicFunctionExecutionMode;
    existingFlatLogicFunctionMaps?: AllFlatEntityMaps['flatLogicFunctionMaps'];
    connectionFlowLogicFunctionUniversalIdentifiers?: Set<string>;
  }) =>
    fromLogicFunctionManifestToUniversalFlatLogicFunction({
      logicFunctionManifest,
      applicationUniversalIdentifier,
      applicationSourceType,
      logicFunctionExecutionMode,
      existingFlatLogicFunctionMaps,
      connectionFlowLogicFunctionUniversalIdentifiers,
      now,
    });

  it('caps the timeout of a function a connection provider runs during the connection flow', () => {
    const result = convert({
      logicFunctionManifest: buildLogicFunctionManifest({
        timeoutSeconds: 120,
      }),
      applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
      connectionFlowLogicFunctionUniversalIdentifiers: new Set([
        logicFunctionUniversalIdentifier,
      ]),
    });

    expect(result.timeoutSeconds).toBe(
      CONNECTION_FLOW_LOGIC_FUNCTION_TIMEOUT_SECONDS,
    );
  });

  it('keeps a shorter timeout on a connection flow function and the declared one elsewhere', () => {
    expect(
      convert({
        logicFunctionManifest: buildLogicFunctionManifest({
          timeoutSeconds: 5,
        }),
        applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
        connectionFlowLogicFunctionUniversalIdentifiers: new Set([
          logicFunctionUniversalIdentifier,
        ]),
      }).timeoutSeconds,
    ).toBe(5);
    expect(
      convert({
        logicFunctionManifest: buildLogicFunctionManifest({
          timeoutSeconds: 120,
        }),
        applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
      }).timeoutSeconds,
    ).toBe(120);
  });

  it.each([
    ApplicationRegistrationSourceType.TARBALL,
    ApplicationRegistrationSourceType.NPM,
  ])(
    'should set PREBUILT execution mode for a new function of a %s application',
    (applicationSourceType) => {
      const result = convert({ applicationSourceType });

      expect(result.executionMode).toBe(LogicFunctionExecutionMode.PREBUILT);
      expect(result.checksum).toBe('checksum-1');
      expect(result.isBuildUpToDate).toBe(true);
    },
  );

  it.each([
    ApplicationRegistrationSourceType.LOCAL,
    ApplicationRegistrationSourceType.OAUTH_ONLY,
  ])(
    'should keep LIVE execution mode for a new function of a %s application',
    (applicationSourceType) => {
      const result = convert({ applicationSourceType });

      expect(result.executionMode).toBe(LogicFunctionExecutionMode.LIVE);
    },
  );

  it.each([
    [LogicFunctionExecutionMode.LIVE, LogicFunctionExecutionMode.PREBUILT],
    [LogicFunctionExecutionMode.PREBUILT, LogicFunctionExecutionMode.LIVE],
  ])(
    'should move an existing %s function to the requested %s execution mode',
    (existingExecutionMode, logicFunctionExecutionMode) => {
      const result = convert({
        applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
        logicFunctionExecutionMode,
        existingFlatLogicFunctionMaps: buildFlatLogicFunctionMaps(
          existingExecutionMode,
        ),
      });

      expect(result.executionMode).toBe(logicFunctionExecutionMode);
    },
  );

  it('should ignore a requested PREBUILT execution mode without a checksum', () => {
    const result = convert({
      logicFunctionManifest: buildLogicFunctionManifest({
        builtHandlerChecksum: undefined,
      }),
      applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
      logicFunctionExecutionMode: LogicFunctionExecutionMode.PREBUILT,
    });

    expect(result.executionMode).toBe(LogicFunctionExecutionMode.LIVE);
  });

  it.each([['empty', ''] as const, ['undefined', undefined] as const])(
    'should fall back to LIVE for a packaged application with an %s checksum',
    (_label, builtHandlerChecksum) => {
      const result = convert({
        logicFunctionManifest: buildLogicFunctionManifest({
          builtHandlerChecksum,
        }),
        applicationSourceType: ApplicationRegistrationSourceType.NPM,
      });

      expect(result.executionMode).toBe(LogicFunctionExecutionMode.LIVE);
    },
  );

  it('should keep the execution mode of an already synced function', () => {
    const result = convert({
      applicationSourceType: ApplicationRegistrationSourceType.NPM,
      existingFlatLogicFunctionMaps: buildFlatLogicFunctionMaps(
        LogicFunctionExecutionMode.LIVE,
      ),
    });

    expect(result.executionMode).toBe(LogicFunctionExecutionMode.LIVE);
  });

  it('should keep PREBUILT on an already synced function', () => {
    const result = convert({
      applicationSourceType: ApplicationRegistrationSourceType.NPM,
      existingFlatLogicFunctionMaps: buildFlatLogicFunctionMaps(
        LogicFunctionExecutionMode.PREBUILT,
      ),
    });

    expect(result.executionMode).toBe(LogicFunctionExecutionMode.PREBUILT);
  });

  it.each([['empty', ''] as const, ['undefined', undefined] as const])(
    'should keep an already synced function PREBUILT when the manifest has an %s checksum',
    (_label, builtHandlerChecksum) => {
      const result = convert({
        logicFunctionManifest: buildLogicFunctionManifest({
          builtHandlerChecksum,
        }),
        applicationSourceType: ApplicationRegistrationSourceType.NPM,
        existingFlatLogicFunctionMaps: buildFlatLogicFunctionMaps(
          LogicFunctionExecutionMode.PREBUILT,
        ),
      });

      expect(result.executionMode).toBe(LogicFunctionExecutionMode.PREBUILT);
    },
  );

  it('should derive the name from the handler when the manifest has no name', () => {
    const result = convert({
      logicFunctionManifest: buildLogicFunctionManifest({
        name: undefined,
        handlerName: 'myHandler',
      }),
      applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
    });

    expect(result.name).toBe('myHandler');
  });

  it('stores an app event trigger and no database event trigger', () => {
    const result = convert({
      logicFunctionManifest: buildLogicFunctionManifest({
        eventTriggerSettings: {
          on: 'appEvent',
          eventUniversalIdentifier: '9b2c1d3e-4f5a-4b6c-8d7e-0f1a2b3c4d5e',
        },
      }),
      applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
    });

    expect(result).toEqual(
      expect.objectContaining({
        appEventTriggerSettings: {
          eventUniversalIdentifier: '9b2c1d3e-4f5a-4b6c-8d7e-0f1a2b3c4d5e',
        },
        databaseEventTriggerSettings: null,
      }),
    );
  });

  it('stores a database event trigger and no app event trigger', () => {
    const result = convert({
      logicFunctionManifest: buildLogicFunctionManifest({
        databaseEventTriggerSettings: { eventName: 'company.created' },
      }),
      applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
    });

    expect(result.appEventTriggerSettings).toBeNull();
    expect(result.databaseEventTriggerSettings).toEqual(
      expect.objectContaining({ eventName: 'company.created' }),
    );
  });

  it('stores no event trigger when the manifest declares none', () => {
    const result = convert({
      applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
    });

    expect(result.appEventTriggerSettings).toBeNull();
    expect(result.databaseEventTriggerSettings).toBeNull();
  });

  it('stores the declaration order of workflow action inputs, which jsonb does not keep', () => {
    const result = convert({
      applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
      logicFunctionManifest: buildLogicFunctionManifest({
        workflowActionTriggerSettings: {
          label: 'Send',
          inputSchema: [
            {
              type: 'object',
              properties: {
                connectedAccountId: { type: 'string' },
                messageText: { type: 'string', multiline: true },
              },
            },
          ],
        },
      }),
    });

    expect(result.workflowActionTriggerSettings).toEqual({
      label: 'Send',
      inputSchema: [
        {
          type: 'object',
          properties: {
            connectedAccountId: { type: 'string', position: 0 },
            messageText: { type: 'string', multiline: true, position: 1 },
          },
        },
      ],
    });
  });
});
