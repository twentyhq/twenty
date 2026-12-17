import { type AlloCallAnsweredEvent } from 'src/logic-functions/types/allo-call-answered-event.type';

export type AlloCallAnswer = Pick<
  AlloCallAnsweredEvent,
  'startedAt' | 'answeredAt'
>;
