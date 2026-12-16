import { createHash } from 'node:crypto';

// Occurrence ids refuse the `@` of Instagram user ids
export const buildInstagramEventId = ({
  eventName,
  stableParts,
}: {
  eventName: string;
  stableParts: string[];
}): string =>
  `instagram-${eventName}.${createHash('sha256').update(stableParts.join('.')).digest('hex')}`;
