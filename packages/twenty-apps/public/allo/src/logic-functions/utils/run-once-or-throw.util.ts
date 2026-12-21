import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

// Flagged only once it ran, so a retried connection hook still runs it
export const runOnceOrThrow = async ({
  onceKey,
  runOrThrow,
}: {
  onceKey: string;
  runOrThrow: () => Promise<void>;
}): Promise<void> => {
  if (isDefined(await kv.get<boolean>(onceKey))) {
    return;
  }

  await runOrThrow();
  await kv.set(onceKey, true);
};
