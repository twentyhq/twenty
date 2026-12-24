import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { LambdaApplicationExecutorService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-application-executor.service';
import { type LambdaExecutorContext } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-context.type';
import { getApplicationLambdaExecutorName } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-name.util';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';

const WORKSPACE_ID = 'workspace-id';
const CHECKSUM = 'a'.repeat(32);

const FLAT_APPLICATION = {
  id: 'application-id',
  universalIdentifier: 'application-universal-identifier',
  sourceType: ApplicationRegistrationSourceType.NPM,
} as FlatApplication;

const FLAT_LOGIC_FUNCTION = {
  id: 'logic-function-id',
  universalIdentifier: 'logic-function-universal-identifier',
  workspaceId: WORKSPACE_ID,
  applicationId: FLAT_APPLICATION.id,
  deletedAt: null,
  executionMode: LogicFunctionExecutionMode.PREBUILT,
  isBuildUpToDate: true,
  builtHandlerPath: 'dist/index.mjs',
  checksum: CHECKSUM,
} as ExecutableFlatLogicFunction;

const APPLICATION_LAMBDA_NAME = getApplicationLambdaExecutorName({
  workspaceId: WORKSPACE_ID,
  applicationUniversalIdentifier: FLAT_APPLICATION.universalIdentifier,
});

const UP_TO_DATE = {
  lambdaExecutor: {},
  isConfigured: true,
  isCodeInstalled: true,
};
const ABSENT = {
  lambdaExecutor: undefined,
  isConfigured: false,
  isCodeInstalled: false,
};

const createService = ({
  applicationExecutorState,
  requestApplicationWarmUp = jest.fn().mockResolvedValue(undefined),
}: {
  applicationExecutorState: object;
  requestApplicationWarmUp?: jest.Mock;
}) => {
  const cache = new Map<string, unknown>();
  const getExecutorState = jest.fn(
    async ({ executorDefinition }: LambdaExecutorContext) =>
      executorDefinition.functionName === APPLICATION_LAMBDA_NAME
        ? applicationExecutorState
        : UP_TO_DATE,
  );
  const constructorArgs = [
    {
      requestApplicationWarmUp,
      cacheStorageService: {
        get: async (key: string) => cache.get(key),
        setIfAbsent: async (key: string, value: unknown) => {
          const isAbsent = !cache.has(key);

          cache.set(key, value);

          return isAbsent;
        },
      },
    },
    { getFunctionCacheKey: (functionName: string) => functionName },
    { getExecutorState },
  ] as unknown as ConstructorParameters<
    typeof LambdaApplicationExecutorService
  >;

  return {
    service: new LambdaApplicationExecutorService(...constructorArgs),
    getExecutorState,
    requestApplicationWarmUp,
  };
};

const RUN_CONTEXT = {
  flatLogicFunction: FLAT_LOGIC_FUNCTION,
  flatApplication: FLAT_APPLICATION,
  isEgressProxied: false,
};

describe('LambdaApplicationExecutorService.prepareRun', () => {
  it('runs the bundle of the function on the Lambda of the application', async () => {
    const { service } = createService({ applicationExecutorState: UP_TO_DATE });

    expect(await service.prepareRun(RUN_CONTEXT)).toEqual({
      functionName: APPLICATION_LAMBDA_NAME,
      bundlePath: `functions/${CHECKSUM}.mjs`,
    });
  });

  it('requests a missing Lambda once and keeps the function on its own meanwhile', async () => {
    const { service, getExecutorState, requestApplicationWarmUp } =
      createService({ applicationExecutorState: ABSENT });

    expect(await service.prepareRun(RUN_CONTEXT)).toBeUndefined();
    expect(await service.prepareRun(RUN_CONTEXT)).toBeUndefined();

    expect(requestApplicationWarmUp).toHaveBeenCalledTimes(1);
    expect(requestApplicationWarmUp).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      applicationId: FLAT_APPLICATION.id,
      applicationUniversalIdentifier: FLAT_APPLICATION.universalIdentifier,
    });
    expect(
      getExecutorState.mock.calls.filter(
        ([{ executorDefinition }]) =>
          executorDefinition.functionName === APPLICATION_LAMBDA_NAME,
      ),
    ).toHaveLength(1);
  });

  it('still runs the function when the Lambda cannot be requested', async () => {
    const { service } = createService({
      applicationExecutorState: ABSENT,
      requestApplicationWarmUp: jest
        .fn()
        .mockRejectedValue(new Error('Queue unavailable')),
    });

    expect(await service.prepareRun(RUN_CONTEXT)).toBeUndefined();
  });

  it.each([
    [
      'a LIVE function',
      {
        flatLogicFunction: {
          ...FLAT_LOGIC_FUNCTION,
          executionMode: LogicFunctionExecutionMode.LIVE,
        },
      },
    ],
    [
      'a function of an application that is not packaged',
      {
        flatApplication: {
          ...FLAT_APPLICATION,
          sourceType: ApplicationRegistrationSourceType.LOCAL,
        },
      },
    ],
  ])('leaves %s on its own Lambda', async (_, overrides) => {
    const { service, getExecutorState } = createService({
      applicationExecutorState: UP_TO_DATE,
    });

    expect(
      await service.prepareRun({ ...RUN_CONTEXT, ...overrides }),
    ).toBeUndefined();
    expect(getExecutorState).not.toHaveBeenCalled();
  });
});
