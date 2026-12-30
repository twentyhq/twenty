export type AppEventTriggerManifestSettings = {
  on: 'appEvent';
  eventUniversalIdentifier: string;
  condition?: string;
};
