import { validateFieldMetadataComputedOnReadNotIndexedCrossEntity } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-field-metadata-computed-on-read-not-indexed-cross-entity.util';
import { validateFieldMetadataDefaultValueOptionCrossEntity } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-field-metadata-default-value-option-cross-entity.util';
import { validateFieldMetadataNotUsedByRowLevelPermissionPredicateCrossEntity } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-field-metadata-not-used-by-row-level-permission-predicate-cross-entity.util';
import { validateNavigationMenuItemPageLayoutReferenceCrossEntity } from 'src/engine/metadata-modules/flat-navigation-menu-item/validators/utils/validate-navigation-menu-item-page-layout-reference-cross-entity.util';
import { validatePageLayoutFilterPageLayoutTypeCrossEntity } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-page-layout-type-cross-entity.util';
import { validateObjectMetadataCrossEntity } from 'src/engine/metadata-modules/flat-object-metadata/validators/utils/validate-object-metadata-cross-entity.util';
import { validatePermissionFlagNotInUseCrossEntity } from 'src/engine/metadata-modules/flat-permission-flag/validators/utils/validate-permission-flag-not-in-use-cross-entity.util';
import { validateViewFieldLabelIdentifierCrossEntity } from 'src/engine/metadata-modules/flat-view-field/validators/utils/validate-view-field-label-identifier-cross-entity.util';
import { validateViewGroupFieldValueAvailabilityCrossEntity } from 'src/engine/metadata-modules/flat-view-group/validators/utils/validate-view-group-field-value-availability-cross-entity.util';
import {
  type OrchestratorActionsReport,
  type OrchestratorFailureReport,
} from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { EMPTY_ORCHESTRATOR_FAILURE_REPORT } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-failure-report.constant';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';
import { validateUniversalIdentifierCrossEntityUniquenessThroughReportMutation } from 'src/engine/workspace-manager/workspace-migration/utils/validate-universal-identifier-cross-entity-uniqueness-through-report-mutation.util';

export const crossEntityTransversalValidation = ({
  optimisticUniversalFlatMaps,
  orchestratorActionsReport,
  fromFlatFieldMetadataMaps,
  fromFlatFieldMetadataOptionMaps,
  workspaceFlatIndexMaps,
  workspaceFlatViewGroupMaps,
  buildOptions,
}: {
  optimisticUniversalFlatMaps: AllUniversalFlatEntityMaps;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    | 'applicationUniversalIdentifier'
    | 'workspaceCustomApplicationUniversalIdentifier'
  >;
  orchestratorActionsReport: OrchestratorActionsReport;
  fromFlatFieldMetadataMaps:
    | MetadataUniversalFlatEntityMaps<'fieldMetadata'>
    | undefined;
  fromFlatFieldMetadataOptionMaps:
    | MetadataUniversalFlatEntityMaps<'fieldMetadataOption'>
    | undefined;
  workspaceFlatIndexMaps?: MetadataUniversalFlatEntityMaps<'index'>;
  workspaceFlatViewGroupMaps?: MetadataUniversalFlatEntityMaps<'viewGroup'>;
}): OrchestratorFailureReport => {
  const crossEntityFailureReport = EMPTY_ORCHESTRATOR_FAILURE_REPORT();

  const { objectMetadata } = validateObjectMetadataCrossEntity({
    optimisticUniversalFlatMaps,
    orchestratorActionsReport,
  });

  const { viewField } = validateViewFieldLabelIdentifierCrossEntity({
    optimisticUniversalFlatMaps,
    deletedViewFieldActions: orchestratorActionsReport.viewField.delete,
  });

  const { permissionFlag } = validatePermissionFlagNotInUseCrossEntity({
    optimisticUniversalFlatMaps,
    deletedPermissionFlagActions:
      orchestratorActionsReport.permissionFlag.delete,
  });

  const { fieldMetadata } =
    validateFieldMetadataNotUsedByRowLevelPermissionPredicateCrossEntity({
      fromFlatFieldMetadataMaps,
      optimisticUniversalFlatMaps,
      orchestratorActionsReport,
    });

  const { fieldMetadata: fieldMetadataDefaultValue } =
    validateFieldMetadataDefaultValueOptionCrossEntity({
      fromFlatFieldMetadataOptionMaps,
      optimisticUniversalFlatMaps,
      orchestratorActionsReport,
      isWorkspaceCaller:
        buildOptions.applicationUniversalIdentifier ===
        buildOptions.workspaceCustomApplicationUniversalIdentifier,
    });

  const { fieldMetadata: fieldMetadataComputedOnReadIndex } =
    validateFieldMetadataComputedOnReadNotIndexedCrossEntity({
      fromFlatFieldMetadataMaps,
      workspaceFlatIndexMaps,
      optimisticUniversalFlatMaps,
      orchestratorActionsReport,
    });

  const { navigationMenuItem } =
    validateNavigationMenuItemPageLayoutReferenceCrossEntity({
      optimisticUniversalFlatMaps,
      orchestratorActionsReport,
    });

  const { pageLayout } = validatePageLayoutFilterPageLayoutTypeCrossEntity({
    optimisticUniversalFlatMaps,
    orchestratorActionsReport,
  });

  const { viewGroup } = validateViewGroupFieldValueAvailabilityCrossEntity({
    workspaceFlatViewGroupMaps,
    optimisticUniversalFlatMaps,
    orchestratorActionsReport,
  });

  crossEntityFailureReport.objectMetadata.push(...objectMetadata);
  crossEntityFailureReport.viewField.push(...viewField);
  crossEntityFailureReport.viewGroup.push(...viewGroup);
  crossEntityFailureReport.permissionFlag.push(...permissionFlag);
  crossEntityFailureReport.navigationMenuItem.push(...navigationMenuItem);
  crossEntityFailureReport.pageLayout.push(...pageLayout);
  crossEntityFailureReport.fieldMetadata.push(
    ...fieldMetadata,
    ...fieldMetadataDefaultValue,
    ...fieldMetadataComputedOnReadIndex,
  );

  validateUniversalIdentifierCrossEntityUniquenessThroughReportMutation({
    optimisticUniversalFlatMaps,
    orchestratorActionsReport,
    orchestratorFailureReport: crossEntityFailureReport,
  });

  return crossEntityFailureReport;
};
