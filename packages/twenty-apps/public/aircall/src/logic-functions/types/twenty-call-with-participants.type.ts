type TwentyParticipantNode = {
  role: string;
  displayName?: string | null;
  person?: {
    name?: { firstName?: string | null; lastName?: string | null } | null;
  } | null;
};

export type TwentyCallWithParticipants = {
  id: string;
  title?: string | null;
  deletedAt?: string | null;
  direction: string;
  startedAt?: string | null;
  endedAt?: string | null;
  callParticipants?: { edges: { node: TwentyParticipantNode }[] } | null;
};
