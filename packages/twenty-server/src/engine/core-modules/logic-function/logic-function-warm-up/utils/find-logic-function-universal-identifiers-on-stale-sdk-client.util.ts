import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { canLogicFunctionUseSdkClientCore } from 'src/engine/metadata-modules/logic-function/utils/can-logic-function-use-sdk-client-core.util';
import {
  isLogicFunctionReadyForPrebuiltInstall,
  type LogicFunctionPrebuiltStateFields,
} from 'src/engine/metadata-modules/logic-function/utils/is-logic-function-ready-for-prebuilt-install.util';

type LogicFunctionSdkClientFields = LogicFunctionPrebuiltStateFields &
  Pick<FlatLogicFunction, 'universalIdentifier' | 'usesSdkClientCore'>;

export const findLogicFunctionUniversalIdentifiersOnStaleSdkClient = ({
  flatLogicFunctions,
  previousSdkClientCoreChecksum,
  sdkClientCoreChecksum,
}: {
  flatLogicFunctions: LogicFunctionSdkClientFields[];
  previousSdkClientCoreChecksum: string | null;
  sdkClientCoreChecksum: string | null;
}): string[] => {
  const universalIdentifiers = flatLogicFunctions
    .filter(
      (flatLogicFunction) =>
        isLogicFunctionReadyForPrebuiltInstall(flatLogicFunction) &&
        canLogicFunctionUseSdkClientCore(flatLogicFunction),
    )
    .map(({ universalIdentifier }) => universalIdentifier);

  // Same client: one run rebuilds the shared layer, which makes the others current again.
  return previousSdkClientCoreChecksum === sdkClientCoreChecksum
    ? universalIdentifiers.slice(0, 1)
    : universalIdentifiers;
};
