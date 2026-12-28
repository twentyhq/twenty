export type InstalledApplicationChange = {
  type:
    | 'INSTALL'
    | 'UPGRADE'
    | 'UNINSTALL'
    | 'ENABLE_AUTO_UPGRADE'
    | 'DISABLE_AUTO_UPGRADE';
  universalIdentifier: string;
  name: string;
  currentVersion: string | null;
  targetVersion: string | null;
  requestedCapabilities: string[];
  requestedIframeMediaPermissions: {
    origin: string;
    microphone: boolean;
    camera: boolean;
  }[];
};
