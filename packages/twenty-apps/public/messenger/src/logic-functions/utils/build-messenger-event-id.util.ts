import { createHash } from 'node:crypto';

// Occurrence ids refuse the `@` of Messenger user ids
export const buildMessengerEventId = ({
  eventName,
  stableParts,
}: {
  eventName: string;
  stableParts: string[];
}): string =>
  `messenger-${eventName}.${createHash('sha256').update(stableParts.join('.')).digest('hex')}`;
