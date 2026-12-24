import { isDefined } from 'twenty-shared/utils';

import { isPackagedApplicationSource } from 'src/engine/core-modules/application/application-registration/utils/is-packaged-application-source.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isLambdaBundleChecksum } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-bundle-checksum.util';
import { isLogicFunctionReadyForPrebuiltInstall } from 'src/engine/metadata-modules/logic-function/utils/is-logic-function-ready-for-prebuilt-install.util';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

export const isLogicFunctionInApplicationLambdaExecutor = ({
  flatLogicFunction,
  flatApplication,
}: {
  flatLogicFunction: Pick<
    FlatLogicFunction,
    | 'applicationId'
    | 'deletedAt'
    | 'executionMode'
    | 'isBuildUpToDate'
    | 'checksum'
  >;
  flatApplication: Pick<FlatApplication, 'id' | 'sourceType'>;
}): boolean =>
  isPackagedApplicationSource(flatApplication.sourceType) &&
  flatLogicFunction.applicationId === flatApplication.id &&
  !isDefined(flatLogicFunction.deletedAt) &&
  isLogicFunctionReadyForPrebuiltInstall(flatLogicFunction) &&
  isLambdaBundleChecksum(flatLogicFunction.checksum);
