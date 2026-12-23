import { findLogicFunctionUniversalIdentifiersOnStaleSdkClient } from 'src/engine/core-modules/logic-function/logic-function-warm-up/utils/find-logic-function-universal-identifiers-on-stale-sdk-client.util';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';

const PREBUILT_LOGIC_FUNCTION = {
  executionMode: LogicFunctionExecutionMode.PREBUILT,
  isBuildUpToDate: true,
  checksum: 'bundle',
  usesSdkClientCore: true,
};

const FLAT_LOGIC_FUNCTIONS = [
  {
    ...PREBUILT_LOGIC_FUNCTION,
    universalIdentifier: 'metadata-only',
    usesSdkClientCore: false,
  },
  {
    ...PREBUILT_LOGIC_FUNCTION,
    universalIdentifier: 'live',
    executionMode: LogicFunctionExecutionMode.LIVE,
  },
  { ...PREBUILT_LOGIC_FUNCTION, universalIdentifier: 'uses-core' },
  {
    ...PREBUILT_LOGIC_FUNCTION,
    universalIdentifier: 'built-before-the-flag',
    usesSdkClientCore: null,
  },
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
