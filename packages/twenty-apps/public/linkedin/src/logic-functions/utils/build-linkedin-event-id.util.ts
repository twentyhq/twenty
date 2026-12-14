import { createHash } from 'node:crypto';

// Occurrence ids are capped at 128 characters, and LinkedIn member ids are long
export const buildLinkedinEventId = ({
  eventName,
  stableParts,
}: {
  eventName: string;
  stableParts: string[];
}): string =>
  `linkedin-${eventName}.${createHash('sha256').update(stableParts.join('.')).digest('hex')}`;
