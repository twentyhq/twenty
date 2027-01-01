import { type AircallUtterance } from 'src/logic-functions/types/aircall-utterance.type';
import { type TwentyTranscriptEntry } from 'src/logic-functions/types/twenty-transcript-entry.type';

// The shape that Twenty's transcript widget reads; one utterance is one word
export const buildTwentyTranscript = ({
  utterances,
  externalName,
  teammateName,
}: {
  utterances: AircallUtterance[];
  externalName: string | null;
  teammateName: string | null;
}): TwentyTranscriptEntry[] => {
  const teammateIds = new Set(
    utterances
      .filter(({ isExternal }) => !isExternal)
      .map(({ teammateId }) => teammateId),
  );
  // The call names one teammate, so nobody is named when a transferred call has several
  const internalName = teammateIds.size === 1 ? teammateName : null;

  return utterances.map(({ text, startSeconds, isExternal }) => ({
    participant: { name: isExternal ? externalName : internalName },
    words: [{ text, start_timestamp: { relative: startSeconds } }],
  }));
};
