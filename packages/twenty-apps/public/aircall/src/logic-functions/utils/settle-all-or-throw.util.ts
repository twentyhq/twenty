import { AircallWebhookRegistrationError } from 'src/logic-functions/types/aircall-webhook-registration-error';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const settleAllOrThrow = async (
  operations: Promise<unknown>[],
): Promise<void> => {
  const outcomes = await Promise.allSettled(operations);
  const failures = outcomes.filter((outcome) => outcome.status === 'rejected');

  if (failures.length > 0) {
    throw new AircallWebhookRegistrationError({
      message: failures.map(({ reason }) => toErrorMessage(reason)).join('; '),
    });
  }
};
