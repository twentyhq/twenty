import { isDefined } from 'twenty-shared/utils';

export const waitForCreditOneTimeTopUpGrant = async ({
  fetchWorkspaceCreditsTotalGranted,
  initialWorkspaceCreditsTotalGranted,
  waitBeforeAttempt,
  maxAttempts,
}: {
  fetchWorkspaceCreditsTotalGranted: () => Promise<number | undefined>;
  initialWorkspaceCreditsTotalGranted: number;
  waitBeforeAttempt: () => Promise<unknown>;
  maxAttempts: number;
}): Promise<boolean> => {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await waitBeforeAttempt();

    let workspaceCreditsTotalGranted: number | undefined;

    try {
      workspaceCreditsTotalGranted = await fetchWorkspaceCreditsTotalGranted();
    } catch {
      continue;
    }

    if (
      isDefined(workspaceCreditsTotalGranted) &&
      workspaceCreditsTotalGranted > initialWorkspaceCreditsTotalGranted
    ) {
      return true;
    }
  }

  return false;
};
