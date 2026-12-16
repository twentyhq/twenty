import { createHash } from 'node:crypto';

// Occurrence ids refuse the `@` of Telegram user ids
export const buildTelegramEventId = ({
  eventName,
  stableParts,
}: {
  eventName: string;
  stableParts: string[];
}): string =>
  `telegram-${eventName}.${createHash('sha256').update(stableParts.join('.')).digest('hex')}`;
