import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS } from 'src/engine/metadata-modules/flat-page-layout-filter/constants/page-layout-types-supporting-filters.constant';
import { PageLayoutExceptionCode } from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import {
  type OrchestratorActionsReport,
  type OrchestratorFailureReport,
} from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';

export const validatePageLayoutFilterPageLayoutTypeCrossEntity = ({
  optimisticUniversalFlatMaps,
  orchestratorActionsReport,
}: {
  optimisticUniversalFlatMaps: Pick<
    AllUniversalFlatEntityMaps,
    'flatPageLayoutFilterMaps' | 'flatPageLayoutMaps'
  >;
  orchestratorActionsReport: Pick<OrchestratorActionsReport, 'pageLayout'>;
}): Pick<OrchestratorFailureReport, 'pageLayout'> => {
  const validationErrors: Pick<OrchestratorFailureReport, 'pageLayout'> = {
    pageLayout: [],
  };

  const updatedPageLayoutUniversalIdentifiers = new Set<string>(
    orchestratorActionsReport.pageLayout.update.map(
      (action) => action.universalIdentifier,
    ),
  );

  if (updatedPageLayoutUniversalIdentifiers.size === 0) {
    return validationErrors;
  }

  const pageLayoutUniversalIdentifiersWithFilters = new Set<string>(
    Object.values(
      optimisticUniversalFlatMaps.flatPageLayoutFilterMaps
        .byUniversalIdentifier,
    )
      .filter(isDefined)
      .map((pageLayoutFilter) => pageLayoutFilter.pageLayoutUniversalIdentifier)
      .filter((pageLayoutUniversalIdentifier) =>
        updatedPageLayoutUniversalIdentifiers.has(
          pageLayoutUniversalIdentifier,
        ),
      ),
  );

  for (const universalIdentifier of pageLayoutUniversalIdentifiersWithFilters) {
    const pageLayout = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticUniversalFlatMaps.flatPageLayoutMaps,
    });

    if (
      !isDefined(pageLayout) ||
      PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS.includes(pageLayout.type)
    ) {
      continue;
    }

    const pageLayoutType = pageLayout.type;

    const failedValidation = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: { universalIdentifier },
      metadataName: 'pageLayout',
      type: 'update',
    });

    failedValidation.errors.push({
      code: PageLayoutExceptionCode.INVALID_PAGE_LAYOUT_DATA,
      message: t`A page layout with filters cannot become a ${pageLayoutType} page layout`,
      userFriendlyMessage: msg`Remove the filters before changing this page to a type that does not support them`,
      value: pageLayoutType,
    });

    validationErrors.pageLayout.push(failedValidation);
  }

  return validationErrors;
};
