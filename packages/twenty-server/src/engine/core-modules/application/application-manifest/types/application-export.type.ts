import {
  type InstalledApplicationManifest,
  type Manifest,
} from 'twenty-shared/application';
import { type AllMetadataName } from 'twenty-shared/metadata';

import { type ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';

export type ApplicationExportCoverageName = AllMetadataName | 'file';

export type ApplicationExportCoverageEntry = {
  metadataName: AllMetadataName;
  universalIdentifier: string;
  status: ApplicationExportCoverageStatus;
  reason?: string;
};

export type ApplicationExportFileCoverageEntry = Omit<
  ApplicationExportCoverageEntry,
  'metadataName'
> & { metadataName: 'file' };

export type ApplicationExportFile = {
  folder: string;
  path: string;
  content: string;
  encoding?: 'base64';
};

export type ApplicationExport = {
  application: {
    universalIdentifier: string;
    displayName: string;
    sourceType: ApplicationRegistrationSourceType;
  };
  manifest: Manifest;
  installedApplications?: InstalledApplicationManifest[];
  coverage: (
    | ApplicationExportCoverageEntry
    | ApplicationExportFileCoverageEntry
  )[];
  files: ApplicationExportFile[];
};
