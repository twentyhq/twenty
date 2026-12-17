import {
  type EmitEventInput,
  emitEvent,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

export const emitInstagramEvent = async (
  input: EmitEventInput,
): Promise<void> => {
  try {
    await emitEvent(input);
  } catch (error) {
    // The import is idempotent and the event id stable: a retried job emits it once
    throw new RetryableLogicFunctionError(
      `Could not emit event ${input.id}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
