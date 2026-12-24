import { isNonEmptyString } from '@sniptt/guards';

export const findAircallAudioUrl = ({
  recording,
  voicemail,
}: {
  recording?: unknown;
  voicemail?: unknown;
}): string | null => [recording, voicemail].find(isNonEmptyString) ?? null;
