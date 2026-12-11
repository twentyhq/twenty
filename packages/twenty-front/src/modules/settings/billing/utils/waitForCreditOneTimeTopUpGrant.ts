import { isDefined } from 'twenty-shared/utils';

import { logError } from '~/utils/logError';

export const waitForCreditOneTimeTopUpGrant = async ({
  creditAmount,
  fetchWorkspaceCreditsExtraGranted,
  initialWorkspaceCreditsExtraGranted,
  waitBeforeAttempt,
  maxAttempts,
}: {
  creditAmount: number;
  fetchWorkspaceCreditsExtraGranted: () => Promise<number | undefined>;
  initialWorkspaceCreditsExtraGranted: number;
  waitBeforeAttempt: () => Promise<unknown>;
  maxAttempts: number;
}): Promise<boolean> => {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await waitBeforeAttempt();

    const workspaceCreditsExtraGranted =
      await fetchWorkspaceCreditsExtraGranted().catch((error: unknown) => {
        logError(error);

        return undefined;
      });

    if (
      isDefined(workspaceCreditsExtraGranted) &&
      workspaceCreditsExtraGranted >=
        initialWorkspaceCreditsExtraGranted + creditAmount
    ) {
      return true;
    }
  }

  return false;
};
