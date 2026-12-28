import { type InstalledApplicationManifest } from 'twenty-shared/application';

import { type ExportedManifest } from '@/app/types/exported-manifest.type';

export type AppExportCoverageEntry = {
  metadataName: string;
  universalIdentifier: string;
  status: string;
  reason: string | null;
};

export type AppExportFile = {
  folder: string;
  path: string;
  content: string;
  encoding?: 'base64';
};

export type AppExport = {
  application: {
    universalIdentifier: string;
    displayName: string;
    sourceType: string;
  };
  manifest: ExportedManifest;
  // Absent when the workspace does not manage its applications as code
  installedApplications?: InstalledApplicationManifest[];
  coverage: AppExportCoverageEntry[];
  files: AppExportFile[];
};
