import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationExportCoverageEntry } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import {
  getWorkspaceLocalStateReason,
  type WorkspaceLocalStateProperties,
} from 'src/engine/core-modules/application/application-manifest/utils/get-workspace-local-state-reason.util';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';

type CoveredFlatEntity = { universalIdentifier: string };

export const createExportCoverage = () => {
  const entries: ApplicationExportCoverageEntry[] = [];
  const buildAdder =
    (status: ApplicationExportCoverageStatus) =>
    (
      metadataName: AllMetadataName,
      { universalIdentifier }: CoveredFlatEntity,
      reason?: string,
    ) => {
      entries.push({
        metadataName,
        universalIdentifier,
        status,
        ...(isDefined(reason) ? { reason } : {}),
      });
    };
  const addExportedEntry = buildAdder(ApplicationExportCoverageStatus.EXPORTED);

  return {
    entries,
    addExported: (
      metadataName: AllMetadataName,
      flatEntity: CoveredFlatEntity & Partial<WorkspaceLocalStateProperties>,
    ) =>
      addExportedEntry(
        metadataName,
        flatEntity,
        getWorkspaceLocalStateReason({ metadataName, ...flatEntity }),
      ),
    addEngineDerived: buildAdder(
      ApplicationExportCoverageStatus.ENGINE_DERIVED,
    ),
    addExcluded: buildAdder(ApplicationExportCoverageStatus.EXCLUDED),
    addUnsupported: buildAdder(ApplicationExportCoverageStatus.UNSUPPORTED),
  };
};

export type ExportCoverage = ReturnType<typeof createExportCoverage>;
