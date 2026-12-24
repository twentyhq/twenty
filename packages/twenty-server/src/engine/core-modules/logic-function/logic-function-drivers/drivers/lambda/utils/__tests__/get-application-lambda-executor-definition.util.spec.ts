import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { getApplicationLambdaExecutorDefinition } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-application-lambda-executor-definition.util';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';

const FIRST_CHECKSUM = 'a'.repeat(32);
const SECOND_CHECKSUM = 'b'.repeat(32);

const FLAT_APPLICATION = {
  id: 'application-id',
  universalIdentifier: 'application-universal-identifier',
  sourceType: ApplicationRegistrationSourceType.NPM,
};

const buildFlatLogicFunction = (
  overrides: Partial<
    Parameters<
      typeof getApplicationLambdaExecutorDefinition
    >[0]['flatLogicFunctions'][number]
  > = {},
) => ({
  id: 'first',
  applicationId: FLAT_APPLICATION.id,
  deletedAt: null,
  executionMode: LogicFunctionExecutionMode.PREBUILT,
  isBuildUpToDate: true,
  builtHandlerPath: 'dist/first.mjs',
  checksum: FIRST_CHECKSUM,
  ...overrides,
});

const SECOND_LOGIC_FUNCTION = buildFlatLogicFunction({
  id: 'second',
  builtHandlerPath: 'dist/second.mjs',
  checksum: SECOND_CHECKSUM,
});

const getDefinition = (
  flatLogicFunctions: ReturnType<typeof buildFlatLogicFunction>[],
  flatApplication = FLAT_APPLICATION,
) =>
  getApplicationLambdaExecutorDefinition({
    workspaceId: 'workspace-id',
    flatApplication,
    flatLogicFunctions,
  });

describe('getApplicationLambdaExecutorDefinition', () => {
  it('installs one file per bundle', () => {
    expect(
      getDefinition([buildFlatLogicFunction(), SECOND_LOGIC_FUNCTION])?.bundles,
    ).toEqual([
      {
        logicFunctionId: 'first',
        builtHandlerPath: 'dist/first.mjs',
        checksum: FIRST_CHECKSUM,
        filePath: `functions/${FIRST_CHECKSUM}.mjs`,
      },
      {
        logicFunctionId: 'second',
        builtHandlerPath: 'dist/second.mjs',
        checksum: SECOND_CHECKSUM,
        filePath: `functions/${SECOND_CHECKSUM}.mjs`,
      },
    ]);
  });

  it('has a checksum that depends on the bundles, not on their order or repetition', () => {
    const checksum = getDefinition([
      buildFlatLogicFunction(),
      SECOND_LOGIC_FUNCTION,
    ])?.bundleChecksum;

    expect(
      getDefinition([
        SECOND_LOGIC_FUNCTION,
        buildFlatLogicFunction(),
        buildFlatLogicFunction({ id: 'same-bundle' }),
      ])?.bundleChecksum,
    ).toBe(checksum);
    expect(getDefinition([SECOND_LOGIC_FUNCTION])?.bundleChecksum).not.toBe(
      checksum,
    );
  });

  it.each([
    ['of another application', { applicationId: 'other-application-id' }],
    ['deleted', { deletedAt: '2026-01-01T00:00:00.000Z' }],
    ['live', { executionMode: LogicFunctionExecutionMode.LIVE }],
    ['not built', { isBuildUpToDate: false }],
    ['without a checksum', { checksum: null }],
    ['whose checksum is not a hash', { checksum: '../index' }],
  ])('leaves out a function %s', (_, overrides) => {
    expect(
      getDefinition([
        SECOND_LOGIC_FUNCTION,
        buildFlatLogicFunction(overrides),
      ])?.bundles.map(({ logicFunctionId }) => logicFunctionId),
    ).toEqual(['second']);
  });

  it('is undefined with no function to install', () => {
    expect(getDefinition([])).toBeUndefined();
  });

  it('is undefined for an application that is not packaged', () => {
    expect(
      getDefinition([buildFlatLogicFunction()], {
        ...FLAT_APPLICATION,
        sourceType: ApplicationRegistrationSourceType.LOCAL,
      }),
    ).toBeUndefined();
  });
});
