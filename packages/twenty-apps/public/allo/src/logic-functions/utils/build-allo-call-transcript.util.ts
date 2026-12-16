import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type CallRecordingTranscriptEntry } from 'src/logic-functions/types/call-sync-fields.type';
import { getAlloCallExternalParty } from 'src/logic-functions/utils/get-allo-call-external-party.util';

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

  return (Date.parse(time) - Date.parse(startDate)) / 1000;
};

// Same entry shape as the call recorder's, which the transcript widget reads; one segment is one word
export const buildAlloCallTranscript = ({
  call,
  personName,
}: {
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
  >;
  personName: string | null;
}): CallRecordingTranscriptEntry[] => {
  const externalParty = getAlloCallExternalParty(call);
  const teammateName =
    (call.type === 'OUTBOUND' ? call.fromName : call.toName) ?? call.userEmail;
  const nameBySource: Record<string, string | null> = {
    USER: teammateName,
    EXTERNAL: personName ?? externalParty.name ?? externalParty.number,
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
