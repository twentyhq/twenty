import { type EmitEventInput, emitEvent } from 'twenty-sdk/logic-function';

export const emitWhatsappEvent = async (
  input: EmitEventInput,
): Promise<void> => {
  try {
    await emitEvent(input);
  } catch (error) {
    // Syncing messages must not depend on the workflows listening to them
    console.error(`[whatsapp] could not emit event ${input.id}`, error);
  }
};
