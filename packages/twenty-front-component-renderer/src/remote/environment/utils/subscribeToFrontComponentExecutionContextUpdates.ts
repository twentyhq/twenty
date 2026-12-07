import { getFrontComponentExecutionContextListeners } from '@/remote/environment/utils/getFrontComponentExecutionContextListeners';

export const subscribeToFrontComponentExecutionContextUpdates = (
  listener: () => void,
): (() => void) => {
  const executionContextListeners =
    getFrontComponentExecutionContextListeners();

  executionContextListeners.add(listener);

  return () => {
    executionContextListeners.delete(listener);
  };
};
