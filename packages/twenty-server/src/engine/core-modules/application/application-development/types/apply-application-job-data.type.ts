import { type Manifest } from 'twenty-shared/application';

import { type DeclaredInstalledApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/declared-installed-application.input';
import { type ApplicationApplyResult } from 'src/engine/core-modules/application/application-development/types/application-apply-result.type';

export type ApplyApplicationJobData = {
  workspaceId: string;
  manifest: Manifest;
  installedApplications?: DeclaredInstalledApplicationInput[];
  inferDeletionFromMissingEntities: boolean;
  approvedDeletionUniversalIdentifiers: string[];
  // Kept in the data rather than in the progress, whose every update is copied to the events of the queue
  result?: ApplicationApplyResult;
};
