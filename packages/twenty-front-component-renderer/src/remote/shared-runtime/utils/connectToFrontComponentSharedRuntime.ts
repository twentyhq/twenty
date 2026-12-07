import { CustomError, isDefined } from 'twenty-shared/utils';

import { FRONT_COMPONENT_SHARED_RUNTIME_GLOBAL_KEY } from '@/remote/shared-runtime/constants/FrontComponentSharedRuntimeGlobalKey';
import { type FrontComponentSharedRuntimeApi } from '@/remote/shared-runtime/types/FrontComponentSharedRuntimeApi';

const RUNTIME_POLL_INTERVAL_MS = 10;
const RUNTIME_TIMEOUT_MS = 15000;

const readSharedRuntimeApi = (
  runtimeFrameName: string,
): FrontComponentSharedRuntimeApi | undefined => {
  try {
    const runtimeWindow = (
      window.parent.frames as unknown as Record<string, Window | undefined>
    )[runtimeFrameName];

    return (
      runtimeWindow as unknown as
        | Record<string, FrontComponentSharedRuntimeApi | undefined>
        | undefined
    )?.[FRONT_COMPONENT_SHARED_RUNTIME_GLOBAL_KEY];
  } catch {
    return undefined;
  }
};

export const connectToFrontComponentSharedRuntime = async (
  runtimeFrameName: string,
): Promise<FrontComponentSharedRuntimeApi> => {
  const startedAt = performance.now();

  while (performance.now() - startedAt < RUNTIME_TIMEOUT_MS) {
    const sharedRuntimeApi = readSharedRuntimeApi(runtimeFrameName);

    if (isDefined(sharedRuntimeApi)) {
      return sharedRuntimeApi;
    }

    await new Promise((resolve) =>
      setTimeout(resolve, RUNTIME_POLL_INTERVAL_MS),
    );
  }

  throw new CustomError(
    'The front component shared runtime frame did not load',
    'FRONT_COMPONENT_SHARED_RUNTIME_UNAVAILABLE',
  );
};
