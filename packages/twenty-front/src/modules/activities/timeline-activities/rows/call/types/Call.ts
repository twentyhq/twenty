export type Call = {
  id: string;
  title: string | null;
  direction: string;
  status: string;
  startedAt: string | null;
  answeredAt: string | null;
  endedAt: string | null;
  __typename: 'Call';
};
