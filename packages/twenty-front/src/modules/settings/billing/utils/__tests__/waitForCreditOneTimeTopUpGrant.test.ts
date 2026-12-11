import { waitForCreditOneTimeTopUpGrant } from '@/settings/billing/utils/waitForCreditOneTimeTopUpGrant';

jest.mock('~/utils/logError');

type FetchStep = number | undefined | Error;

const runWait = async ({
  steps,
  maxAttempts = 3,
}: {
  steps: FetchStep[];
  maxAttempts?: number;
}) => {
  let fetchCount = 0;
  let waitCount = 0;

  const isGranted = await waitForCreditOneTimeTopUpGrant({
    creditAmount: 10,
    fetchWorkspaceCreditsExtraGranted: async () => {
      const step = steps[Math.min(fetchCount, steps.length - 1)];

      fetchCount++;

      if (step instanceof Error) {
        throw step;
      }

      return step;
    },
    initialWorkspaceCreditsExtraGranted: 100,
    waitBeforeAttempt: async () => {
      waitCount++;
    },
    maxAttempts,
  });

  return { isGranted, fetchCount, waitCount };
};

describe('waitForCreditOneTimeTopUpGrant', () => {
  it('should stop as soon as the granted credits rise by the amount bought', async () => {
    const { isGranted, fetchCount, waitCount } = await runWait({
      steps: [100, 110],
    });

    expect(isGranted).toBe(true);
    expect(fetchCount).toBe(2);
    expect(waitCount).toBe(2);
  });

  it('should keep polling through failed or empty fetches', async () => {
    const { isGranted, fetchCount } = await runWait({
      steps: [new Error('network'), undefined, 110],
    });

    expect(isGranted).toBe(true);
    expect(fetchCount).toBe(3);
  });

  it('should give up when the granted credits rise by less than the amount bought', async () => {
    const { isGranted, fetchCount, waitCount } = await runWait({
      steps: [105],
      maxAttempts: 4,
    });

    expect(isGranted).toBe(false);
    expect(fetchCount).toBe(4);
    expect(waitCount).toBe(4);
  });
});
