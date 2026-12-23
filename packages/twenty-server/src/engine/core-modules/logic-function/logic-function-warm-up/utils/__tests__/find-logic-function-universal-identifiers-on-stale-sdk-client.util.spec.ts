import { findLogicFunctionUniversalIdentifiersOnStaleSdkClient } from 'src/engine/core-modules/logic-function/logic-function-warm-up/utils/find-logic-function-universal-identifiers-on-stale-sdk-client.util';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

const buildFlatLogicFunction = (
  overrides: Partial<FlatLogicFunction>,
): FlatLogicFunction =>
  ({
    executionMode: LogicFunctionExecutionMode.PREBUILT,
    isBuildUpToDate: true,
    checksum: 'bundle',
    usesSdkClientCore: true,
    ...overrides,
  }) as FlatLogicFunction;

const FLAT_LOGIC_FUNCTIONS = [
  buildFlatLogicFunction({
    universalIdentifier: 'metadata-only',
    usesSdkClientCore: false,
  }),
  buildFlatLogicFunction({
    universalIdentifier: 'live',
    executionMode: LogicFunctionExecutionMode.LIVE,
  }),
  buildFlatLogicFunction({ universalIdentifier: 'uses-core' }),
  buildFlatLogicFunction({
    universalIdentifier: 'built-before-the-flag',
    usesSdkClientCore: null,
  }),
];

describe('findLogicFunctionUniversalIdentifiersOnStaleSdkClient', () => {
  it('returns every prebuilt function that can use a changed core client', () => {
    expect(
      findLogicFunctionUniversalIdentifiersOnStaleSdkClient({
        flatLogicFunctions: FLAT_LOGIC_FUNCTIONS,
        previousSdkClientCoreChecksum: 'previous',
        sdkClientCoreChecksum: 'current',
      }),
    ).toEqual(['uses-core', 'built-before-the-flag']);
  });

  it('returns a single function when the regenerated core client is identical', () => {
    expect(
      findLogicFunctionUniversalIdentifiersOnStaleSdkClient({
        flatLogicFunctions: FLAT_LOGIC_FUNCTIONS,
        previousSdkClientCoreChecksum: 'current',
        sdkClientCoreChecksum: 'current',
      }),
    ).toEqual(['uses-core']);
  });
});
