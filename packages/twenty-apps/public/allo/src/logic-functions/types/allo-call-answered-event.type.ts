export type AlloCallAnsweredEvent = {
  fromNumber: string | null;
  toNumber: string | null;
  direction: string | null;
  startedAt: string;
  answeredAt: string;
};
