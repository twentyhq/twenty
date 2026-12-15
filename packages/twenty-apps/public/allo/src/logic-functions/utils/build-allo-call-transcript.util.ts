import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { getAlloCallExternalParty } from 'src/logic-functions/utils/get-allo-call-external-party.util';

type CallRecordingTranscriptEntry = {
  participant: { name: string | null };
  words: { text: string; start_timestamp?: { relative: number } }[];
};

const getSecondsSinceStart = ({
  time,
  startDate,
}: {
  time: string | null;
  startDate: string | null;
}): number | null => {
  if (!isNonEmptyString(time) || !isNonEmptyString(startDate)) {
    return null;
  }

  const seconds = (Date.parse(time) - Date.parse(startDate)) / 1000;

  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
};

// Same entry shape as the call recorder's, which the transcript widget reads; one segment is one word
export const buildAlloCallTranscript = (
  call: Pick<
    AlloCallCompletedEvent,
    | 'type'
    | 'startDate'
    | 'fromNumber'
    | 'fromName'
    | 'toNumber'
    | 'toName'
    | 'userEmail'
    | 'transcriptions'
  >,
): CallRecordingTranscriptEntry[] => {
  const externalParty = getAlloCallExternalParty(call);
  const teammateName =
    (call.type === 'OUTBOUND' ? call.fromName : call.toName) ?? call.userEmail;
  const nameBySource: Record<string, string | null> = {
    USER: teammateName,
    EXTERNAL: externalParty.name ?? externalParty.number,
    AGENT: 'Allo AI',
  };

  return call.transcriptions.map(({ source, time, text }) => {
    const startSeconds = getSecondsSinceStart({
      time,
      startDate: call.startDate,
    });

    return {
      participant: {
        name: isDefined(source) ? (nameBySource[source] ?? null) : null,
      },
      words: [
        {
          text,
          ...(isDefined(startSeconds) && {
            start_timestamp: { relative: startSeconds },
          }),
        },
      ],
    };
  });
};
