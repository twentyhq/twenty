import { getValidTimeZoneOrUndefined } from 'twenty-shared/utils';

import { formatAgentPromptDate } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/format-agent-prompt-date.util';

export const buildAgentRunCurrentDateSection = ({
  now,
  timeZone,
}: {
  now: Date;
  timeZone: string | undefined;
}): string => {
  const resolvedTimeZone = getValidTimeZoneOrUndefined(timeZone) ?? 'UTC';

  const date = formatAgentPromptDate({ date: now, timeZone: resolvedTimeZone });

  const time = new Intl.DateTimeFormat('en-US', {
    timeZone: resolvedTimeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now);

  return `Current date and time: ${date}, ${time} (${resolvedTimeZone}). Work out relative dates such as "tomorrow" or "next week" from it.`;
};
