export type AircallCall = {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  startedAt: string | null;
  answeredAt: string | null;
  endedAt: string | null;
  hasVoicemail: boolean;
  hasRecording: boolean;
  externalNumber: string | null;
  externalName: string | null;
  externalFirstName: string | null;
  externalLastName: string | null;
  lineNumber: string | null;
  lineName: string | null;
  teammateName: string | null;
  teammateEmail: string | null;
};
