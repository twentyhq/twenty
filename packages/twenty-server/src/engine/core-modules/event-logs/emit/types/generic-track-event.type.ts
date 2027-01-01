export type GenericTrackEvent = {
  type: 'track';
  event: string;
  properties: Record<string, unknown>;
  timestamp: string;
  version: string;
  userId?: string;
  workspaceId?: string;
};
