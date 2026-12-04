import { isNonEmptyString } from '@sniptt/guards';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

const MINIMUM_WORK_DURATION_MS = 1000;

export const getAiChatMessageWorkDurationMs = ({
  metadata,
  isStreaming,
  streamEndedAt,
}: {
  metadata: ExtendedUIMessage['metadata'];
  isStreaming: boolean;
  streamEndedAt?: number | null;
}): number | null => {
  const startedAt = metadata?.startedAt;
  const finishedAt = metadata?.finishedAt;

  if (!isNonEmptyString(startedAt)) {
    return null;
  }

  if (
    !isNonEmptyString(finishedAt) &&
    !isStreaming &&
    !isDefined(streamEndedAt)
  ) {
    return null;
  }

  const endedAtMs = isNonEmptyString(finishedAt)
    ? new Date(finishedAt).getTime()
    : isStreaming
      ? Date.now()
      : (streamEndedAt ?? Date.now());
  const durationMs = endedAtMs - new Date(startedAt).getTime();

  return durationMs >= MINIMUM_WORK_DURATION_MS ? durationMs : null;
};
