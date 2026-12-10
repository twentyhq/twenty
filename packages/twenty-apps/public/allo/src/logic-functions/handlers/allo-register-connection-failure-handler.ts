import { isNonEmptyString } from '@sniptt/guards';
import { type LogicFunctionJobFailure } from 'twenty-sdk/logic-function';

import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';
import { type KeyValueStore } from 'src/logic-functions/types/key-value-store.type';
import { getAlloRegistrationFailureKey } from 'src/logic-functions/utils/get-allo-registration-failure-key.util';

export const alloRegisterConnectionFailureHandler = async ({
  failure,
  keyValueStore,
}: {
  failure: Pick<
    LogicFunctionJobFailure<
      Pick<AlloConnectionHookPayload, 'connectedAccountId'>
    >,
    'payload'
  >;
  keyValueStore: Pick<KeyValueStore, 'set'>;
}): Promise<void> => {
  const { connectedAccountId } = failure.payload;

  if (!isNonEmptyString(connectedAccountId)) {
    return;
  }

  await keyValueStore.set(
    getAlloRegistrationFailureKey(connectedAccountId),
    true,
  );
};
