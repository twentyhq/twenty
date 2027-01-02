import { isDefined } from 'twenty-shared/utils';

import { type ExportCoverage } from 'src/engine/core-modules/application/application-manifest/utils/create-export-coverage.util';
import {
  type ChildMetadataName,
  type ParentMetadataName,
  type ParentStatus,
} from 'src/engine/core-modules/application/application-manifest/types/export-classification.type';
import { getParentReason } from 'src/engine/core-modules/application/application-manifest/utils/get-parent-reason.util';
import { type WorkspaceLocalStateProperties } from 'src/engine/core-modules/application/application-manifest/utils/get-workspace-local-state-reason.util';

export type FlatChild = {
  universalIdentifier: string;
} & Partial<WorkspaceLocalStateProperties>;

export type ChildDecision = 'nested' | 'standalone';

export const createChildDecider =
  <TFlatChild extends FlatChild>({
    coverage,
    parentMetadataName,
    parentStatusByUniversalIdentifier,
    getParentUniversalIdentifier,
  }: {
    coverage: ExportCoverage;
    parentMetadataName: ParentMetadataName;
    parentStatusByUniversalIdentifier: ReadonlyMap<string, ParentStatus>;
    getParentUniversalIdentifier: (flatEntity: TFlatChild) => string;
  }) =>
  ({
    metadataName,
    flatEntity,
    isEngineDerived = false,
    unsupportedReason,
    canStandAlone = false,
  }: {
    metadataName: ChildMetadataName;
    flatEntity: TFlatChild;
    isEngineDerived?: boolean;
    unsupportedReason?: string;
    canStandAlone?: boolean;
  }): ChildDecision | undefined => {
    if (isEngineDerived) {
      coverage.addEngineDerived(metadataName, flatEntity);

      return undefined;
    }

    const parentStatus =
      parentStatusByUniversalIdentifier.get(
        getParentUniversalIdentifier(flatEntity),
      ) ?? 'outside';

    if (
      parentStatus !== 'exported' &&
      (parentStatus === 'unsupported' || !canStandAlone)
    ) {
      coverage.addUnsupported(
        metadataName,
        flatEntity,
        getParentReason({
          metadataName,
          parentMetadataName,
          parentStatus,
        }),
      );

      return undefined;
    }

    if (isDefined(unsupportedReason)) {
      coverage.addUnsupported(metadataName, flatEntity, unsupportedReason);

      return undefined;
    }

    coverage.addExported(metadataName, flatEntity);

    return parentStatus === 'exported' ? 'nested' : 'standalone';
  };
