import { type LogicFunctionManifest } from 'twenty-shared/application';

import { fromLogicFunctionManifestToUniversalFlatLogicFunction } from 'src/engine/core-modules/application/application-manifest/converters/from-logic-function-manifest-to-universal-flat-logic-function.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { CONNECTION_FLOW_LOGIC_FUNCTION_TIMEOUT_SECONDS } from 'src/engine/core-modules/application/connection-provider/constants/connection-flow-logic-function-timeout-seconds.constant';
import { LEGACY_LOGIC_FUNCTION_TRIGGER_SETTINGS } from 'src/engine/metadata-modules/logic-function/constants/legacy-logic-function-trigger-settings.constant';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';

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

  const convert = ({
    logicFunctionManifest = buildLogicFunctionManifest(),
    applicationSourceType,
    connectionFlowLogicFunctionUniversalIdentifiers = new Set<string>(),
  }: {
    logicFunctionManifest?: LogicFunctionManifest;
    applicationSourceType: ApplicationRegistrationSourceType;
    connectionFlowLogicFunctionUniversalIdentifiers?: Set<string>;
  }) =>
    fromLogicFunctionManifestToUniversalFlatLogicFunction({
      logicFunctionManifest,
      applicationUniversalIdentifier,
      applicationSourceType,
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
    ApplicationRegistrationSourceType.LOCAL,
    ApplicationRegistrationSourceType.TARBALL,
    ApplicationRegistrationSourceType.NPM,
  ])(
    'should set PREBUILT execution mode for a function of a %s application',
    (applicationSourceType) => {
      const result = convert({ applicationSourceType });

      expect(result.executionMode).toBe(LogicFunctionExecutionMode.PREBUILT);
      expect(result.checksum).toBe('checksum-1');
      expect(result.isBuildUpToDate).toBe(true);
    },
  );

  it.each([
    ApplicationRegistrationSourceType.BUNDLED,
    ApplicationRegistrationSourceType.OAUTH_ONLY,
  ])(
    'should keep LIVE execution mode for a function of a %s application',
    (applicationSourceType) => {
      const result = convert({ applicationSourceType });

      expect(result.executionMode).toBe(LogicFunctionExecutionMode.LIVE);
    },
  );

  it.each([
    [ApplicationRegistrationSourceType.LOCAL, 'empty', ''] as const,
    [ApplicationRegistrationSourceType.LOCAL, 'undefined', undefined] as const,
    [ApplicationRegistrationSourceType.NPM, 'empty', ''] as const,
    [ApplicationRegistrationSourceType.NPM, 'undefined', undefined] as const,
  ])(
    'should fall back to LIVE for a %s application with an %s checksum',
    (applicationSourceType, _label, builtHandlerChecksum) => {
      const result = convert({
        logicFunctionManifest: buildLogicFunctionManifest({
          builtHandlerChecksum,
        }),
        applicationSourceType,
      });

      expect(result.executionMode).toBe(LogicFunctionExecutionMode.LIVE);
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

  it('leaves the triggers of the definition to their own rows', () => {
    const result = convert({
      logicFunctionManifest: buildLogicFunctionManifest({
        cronTriggerSettings: { pattern: '0 9 * * 1' },
        databaseEventTriggerSettings: { eventName: 'company.created' },
      }),
      applicationSourceType: ApplicationRegistrationSourceType.LOCAL,
    });

    expect(result).toMatchObject(LEGACY_LOGIC_FUNCTION_TRIGGER_SETTINGS);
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
