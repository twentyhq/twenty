export type AlloCallCompletedEvent = {
  id: string;
  startDate: string | null;
  type: string | null;
  result: string | null;
  fromNumber: string | null;
  fromName: string | null;
  toNumber: string | null;
  toName: string | null;
  lengthInMinutes: number | null;
  userEmail: string | null;
};
