import { isDefined } from 'twenty-sdk/utils';

import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type TwentyCallFields } from 'src/logic-functions/types/twenty-call-fields.type';
import { buildTwentyCallTitle } from 'src/logic-functions/utils/build-twenty-call-title.util';

const getCallStatus = ({
  answeredAt,
  hasVoicemail,
}: Pick<
  AircallCall,
  'answeredAt' | 'hasVoicemail'
>): TwentyCallFields['status'] => {
  if (isDefined(answeredAt)) {
    return 'ANSWERED';
  }

  return hasVoicemail ? 'VOICEMAIL' : 'NO_ANSWER';
};

export const buildTwentyCallFields = ({
  call: {
    id,
    direction,
    startedAt,
    answeredAt,
    endedAt,
    hasVoicemail,
    externalNumber,
    externalName,
  },
  personName,
}: {
  call: Pick<
    AircallCall,
    | 'id'
    | 'direction'
    | 'startedAt'
    | 'answeredAt'
    | 'endedAt'
    | 'hasVoicemail'
    | 'externalNumber'
    | 'externalName'
  >;
  personName: string | null;
}): TwentyCallFields => ({
  title: buildTwentyCallTitle(
    personName ?? externalName ?? externalNumber ?? 'unknown number',
  ),
  direction,
  status: getCallStatus({ answeredAt, hasVoicemail }),
  startedAt,
  answeredAt,
  endedAt,
  externalId: id,
});
