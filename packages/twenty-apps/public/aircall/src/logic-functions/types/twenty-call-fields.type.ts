import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';

export type TwentyCallFields = Pick<
  AircallCall,
  'direction' | 'startedAt' | 'answeredAt' | 'endedAt'
> & {
  title: string;
  status: 'ANSWERED' | 'VOICEMAIL' | 'NO_ANSWER';
  externalId: string;
};
