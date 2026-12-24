export type TwentyCallParticipant = {
  id: string;
  callId: string;
  role: 'FROM' | 'TO';
  handle: string | null;
  displayName: string | null;
  workspaceMemberId: string | null;
};
