export const INSTALLED_APPLICATION_CHANGE_SELECTION = {
  type: true,
  universalIdentifier: true,
  name: true,
  currentVersion: true,
  targetVersion: true,
  requestedCapabilities: true,
  requestedIframeMediaPermissions: {
    origin: true,
    microphone: true,
    camera: true,
  },
} as const;
