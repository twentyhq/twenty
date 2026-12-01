import { getValidTimeZoneOrUndefined } from 'twenty-shared/utils';

export const buildAgentRunCurrentDateSection = ({
  now,
  timeZone,
}: {
  now: Date;
  timeZone: string | undefined;
}): string => {
  const resolvedTimeZone = getValidTimeZoneOrUndefined(timeZone) ?? 'UTC';

  const dateAndTime = new Intl.DateTimeFormat('en-US', {
    timeZone: resolvedTimeZone,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now);

  return `Current date and time: ${dateAndTime} (${resolvedTimeZone}). Work out relative dates such as "tomorrow" or "next week" from it.`;
};
