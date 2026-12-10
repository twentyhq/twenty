export type CallParticipantRecord = {
  id: string;
  callId: string;
  role: 'FROM' | 'TO';
  handle: string | null;
  displayName: string | null;
  personId: string | null;
  workspaceMemberId: string | null;
};
