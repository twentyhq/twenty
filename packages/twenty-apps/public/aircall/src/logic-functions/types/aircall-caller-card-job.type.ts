import { type AircallInsightCardLine } from 'src/logic-functions/types/aircall-insight-card-line.type';

export type AircallCallerCardJob = {
  connectedAccountId: string;
  aircallCallId: string;
  lines: AircallInsightCardLine[];
};
