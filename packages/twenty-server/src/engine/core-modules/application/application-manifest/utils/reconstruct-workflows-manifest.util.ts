import {
  getWorkflowVersionUniversalIdentifier,
  type WorkflowManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { createExportCoverage } from 'src/engine/core-modules/application/application-manifest/utils/create-export-coverage.util';
import { WORKFLOW_CHANGED_IN_BUILDER_REASON } from 'src/engine/core-modules/application/application-manifest/constants/workflow-changed-in-builder-reason.constant';
import { fromFlatWorkflowToWorkflowManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-workflow-to-workflow-manifest.util';
import { type ApplicationExportCoverageEntry } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { type ConnectedAccountForWorkflowStepResolution } from 'src/engine/metadata-modules/connected-account/types/connected-account-for-workflow-step-resolution.type';
import { buildWorkflowManifestExportReferences } from 'src/engine/core-modules/application/application-manifest/utils/build-workflow-manifest-export-references.util';
import { sortFlatEntitiesByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/sort-flat-entities-by-universal-identifier.util';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';

type ExportedFlatWorkflow = Pick<
  FlatWorkflow,
  | 'applicationUniversalIdentifier'
  | 'universalIdentifier'
  | 'lastPublishedCoreWorkflowVersionId'
>;

// The builder publishes workspace custom application workflows too, under any version identifier
const findPublishedFlatWorkflowVersionCandidate = ({
  flatWorkflow,
  lastPublishedCoreWorkflowVersionId,
  flatWorkflowVersionMaps,
  isWorkspaceCustomApplication,
}: {
  flatWorkflow: ExportedFlatWorkflow;
  lastPublishedCoreWorkflowVersionId: string;
  flatWorkflowVersionMaps: AllFlatEntityMaps['flatWorkflowVersionMaps'];
  isWorkspaceCustomApplication: boolean;
}): FlatWorkflowVersion | undefined => {
  if (isWorkspaceCustomApplication) {
    return findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: lastPublishedCoreWorkflowVersionId,
      flatEntityMaps: flatWorkflowVersionMaps,
    });
  }

  return flatWorkflowVersionMaps.byUniversalIdentifier[
    getWorkflowVersionUniversalIdentifier({
      applicationUniversalIdentifier:
        flatWorkflow.applicationUniversalIdentifier,
      workflowUniversalIdentifier: flatWorkflow.universalIdentifier,
    })
  ];
};

const findExportedFlatWorkflowVersion = ({
  flatWorkflow,
  allFlatEntityMaps: { flatWorkflowVersionMaps },
  isWorkspaceCustomApplication,
}: {
  flatWorkflow: ExportedFlatWorkflow;
  allFlatEntityMaps: Pick<AllFlatEntityMaps, 'flatWorkflowVersionMaps'>;
  isWorkspaceCustomApplication: boolean;
}): FlatWorkflowVersion | undefined => {
  const { lastPublishedCoreWorkflowVersionId } = flatWorkflow;

  if (!isDefined(lastPublishedCoreWorkflowVersionId)) {
    return undefined;
  }

  const flatWorkflowVersion = findPublishedFlatWorkflowVersionCandidate({
    flatWorkflow,
    lastPublishedCoreWorkflowVersionId,
    flatWorkflowVersionMaps,
    isWorkspaceCustomApplication,
  });

  return isDefined(flatWorkflowVersion) &&
    flatWorkflowVersion.status === WorkflowVersionStatus.ACTIVE &&
    flatWorkflowVersion.id === lastPublishedCoreWorkflowVersionId
    ? flatWorkflowVersion
    : undefined;
};

export const reconstructWorkflowsManifest = ({
  applicationAllFlatEntityMaps,
  allFlatEntityMaps,
  exportedObjectUniversalIdentifiers,
  resolvableFieldUniversalIdentifiers,
  exportedAgentUniversalIdentifiers,
  exportedEventUniversalIdentifiers,
  isWorkspaceCustomApplication,
  connectedAccounts,
}: {
  applicationAllFlatEntityMaps: AllFlatEntityMaps;
  allFlatEntityMaps: AllFlatEntityMaps;
  exportedObjectUniversalIdentifiers: ReadonlySet<string>;
  resolvableFieldUniversalIdentifiers: ReadonlySet<string>;
  exportedAgentUniversalIdentifiers: ReadonlySet<string>;
  exportedEventUniversalIdentifiers: ReadonlySet<string>;
  isWorkspaceCustomApplication: boolean;
  connectedAccounts: readonly ConnectedAccountForWorkflowStepResolution[];
}): {
  workflows: WorkflowManifest[];
  coverage: ApplicationExportCoverageEntry[];
} => {
  const workflows: WorkflowManifest[] = [];
  const coverage = createExportCoverage();
  const references = {
    ...buildWorkflowManifestExportReferences({
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      exportedObjectUniversalIdentifiers,
      resolvableFieldUniversalIdentifiers,
      exportedAgentUniversalIdentifiers,
      exportedEventUniversalIdentifiers,
      canReferenceOtherApplicationsWorkflowActions:
        isWorkspaceCustomApplication,
    }),
    connectedAccounts,
  };

  const convertFlatWorkflow = (
    flatWorkflow: FlatWorkflow,
  ): { manifest: WorkflowManifest } | { reason: string } => {
    const flatWorkflowVersion = findExportedFlatWorkflowVersion({
      flatWorkflow,
      allFlatEntityMaps,
      isWorkspaceCustomApplication,
    });

    if (!isDefined(flatWorkflowVersion)) {
      return {
        reason: isWorkspaceCustomApplication
          ? 'workflow without an active version'
          : WORKFLOW_CHANGED_IN_BUILDER_REASON,
      };
    }

    return fromFlatWorkflowToWorkflowManifest({
      flatWorkflow,
      flatWorkflowVersion,
      references,
      ...(isWorkspaceCustomApplication
        ? {
            unreproducibleReason:
              'workflow with settings a manifest cannot reproduce',
          }
        : {}),
    });
  };

  for (const flatWorkflow of sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatWorkflowMaps,
  )) {
    const { universalIdentifier } = flatWorkflow;

    if (flatWorkflow.isSystem) {
      coverage.addExcluded(
        'workflow',
        { universalIdentifier },
        'system workflow',
      );
      continue;
    }

    const conversion = convertFlatWorkflow(flatWorkflow);

    if ('reason' in conversion) {
      coverage.addUnsupported(
        'workflow',
        { universalIdentifier },
        conversion.reason,
      );
      continue;
    }

    coverage.addExported('workflow', flatWorkflow);
    workflows.push(conversion.manifest);
  }

  return { workflows, coverage: coverage.entries };
};
