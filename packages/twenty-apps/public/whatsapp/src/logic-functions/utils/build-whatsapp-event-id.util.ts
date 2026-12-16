import { createHash } from 'node:crypto';

// Occurrence ids refuse the `@` of WhatsApp user ids
export const buildWhatsappEventId = ({
  eventName,
  stableParts,
}: {
  eventName: string;
  stableParts: string[];
}): string =>
  `whatsapp-${eventName}.${createHash('sha256').update(stableParts.join('.')).digest('hex')}`;
