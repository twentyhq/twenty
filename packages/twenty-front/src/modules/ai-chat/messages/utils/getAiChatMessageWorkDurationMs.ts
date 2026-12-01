import { isNonEmptyString } from '@sniptt/guards';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

const MINIMUM_WORK_DURATION_MS = 1000;

const getWorkEndedAtMs = ({
  finishedAt,
  isStreaming,
  streamEndedAt,
}: {
  finishedAt?: string | null;
  isStreaming: boolean;
  streamEndedAt?: number | null;
}): number | null => {
  if (isNonEmptyString(finishedAt)) {
    return new Date(finishedAt).getTime();
  }

  if (isStreaming) {
    return Date.now();
  }

  return isDefined(streamEndedAt) ? streamEndedAt : null;
};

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

  if (!isNonEmptyString(startedAt)) {
    return null;
  }

  const endedAtMs = getWorkEndedAtMs({
    finishedAt: metadata?.finishedAt,
    isStreaming,
    streamEndedAt,
  });

  if (!isDefined(endedAtMs)) {
    return null;
  }

  const durationMs = endedAtMs - new Date(startedAt).getTime();

  return durationMs >= MINIMUM_WORK_DURATION_MS ? durationMs : null;
};
