export type GenericTrackEvent<TEvent extends string = string> = {
  type: 'track';
  event: TEvent;
  properties: Record<string, unknown>;
  timestamp: string;
  version: string;
  userId?: string;
  workspaceId?: string;
};
