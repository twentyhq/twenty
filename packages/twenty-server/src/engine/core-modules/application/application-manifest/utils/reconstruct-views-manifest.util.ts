import {
  type StandaloneViewFieldManifest,
  type ViewManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { forEachNestedChild } from 'src/engine/core-modules/application/application-manifest/utils/for-each-nested-child.util';
import { createExportCoverage } from 'src/engine/core-modules/application/application-manifest/utils/create-export-coverage.util';
import { fromFlatViewFieldGroupToViewFieldGroupManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-field-group-to-view-field-group-manifest.util';
import { fromFlatViewFieldToStandaloneViewFieldManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-field-to-standalone-view-field-manifest.util';
import { fromFlatViewFieldToViewFieldManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-field-to-view-field-manifest.util';
import { fromFlatViewFilterGroupToViewFilterGroupManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-filter-group-to-view-filter-group-manifest.util';
import { fromFlatViewFilterToViewFilterManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-filter-to-view-filter-manifest.util';
import { fromFlatViewGroupToViewGroupManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-group-to-view-group-manifest.util';
import { fromFlatViewSortToViewSortManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-sort-to-view-sort-manifest.util';
import {
  fromFlatViewToViewManifest,
  type ViewChildrenManifests,
} from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-to-view-manifest.util';
import { type ApplicationExportCoverageEntry } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { type ParentStatus } from 'src/engine/core-modules/application/application-manifest/types/export-classification.type';
import { compareByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/compare-by-universal-identifier.util';
import { sortFlatEntitiesByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/sort-flat-entities-by-universal-identifier.util';
import {
  createChildDecider,
  type FlatChild,
} from 'src/engine/core-modules/application/application-manifest/utils/create-child-decider.util';
import { getUnexportedViewFieldGroupReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unexported-view-field-group-reason.util';
import { getUnresolvableFieldReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unresolvable-field-reason.util';
import { getUnsupportedViewFilterReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unsupported-view-filter-reason.util';
import { getUnsupportedViewReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unsupported-view-reason.util';
import { listConditionalAvailabilityFields } from 'src/engine/core-modules/application/application-manifest/utils/list-conditional-availability-fields.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';

type ViewChildren = Required<ViewChildrenManifests>;

type FlatViewChild = FlatChild & { viewUniversalIdentifier: string };

export const reconstructViewsManifest = ({
  applicationAllFlatEntityMaps,
  allFlatEntityMaps,
  exportedObjectUniversalIdentifiers,
}: {
  applicationAllFlatEntityMaps: AllFlatEntityMaps;
  allFlatEntityMaps: AllFlatEntityMaps;
  exportedObjectUniversalIdentifiers: Set<string>;
}): {
  views: ViewManifest[];
  viewFields: StandaloneViewFieldManifest[];
  coverage: ApplicationExportCoverageEntry[];
} => {
  const coverage = createExportCoverage();
  const parentViewStatusByUniversalIdentifier = new Map<string, ParentStatus>();
  const exportedFlatViews: FlatView[] = [];

  for (const flatView of sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatViewMaps,
  )) {
    if (flatView.isSystemSideEffect) {
      coverage.addEngineDerived('view', flatView);
      parentViewStatusByUniversalIdentifier.set(
        flatView.universalIdentifier,
        'engineDerived',
      );
      continue;
    }

    const unsupportedReason = getUnsupportedViewReason({
      flatView,
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      exportedObjectUniversalIdentifiers,
    });

    if (isDefined(unsupportedReason)) {
      coverage.addUnsupported('view', flatView, unsupportedReason);
      parentViewStatusByUniversalIdentifier.set(
        flatView.universalIdentifier,
        'unsupported',
      );
      continue;
    }

    exportedFlatViews.push(flatView);
    parentViewStatusByUniversalIdentifier.set(
      flatView.universalIdentifier,
      'exported',
    );
  }

  const childrenByViewUniversalIdentifier = new Map<string, ViewChildren>(
    exportedFlatViews.map(({ universalIdentifier }) => [
      universalIdentifier,
      {
        fields: [],
        filters: [],
        filterGroups: [],
        groups: [],
        fieldGroups: [],
        sorts: [],
      },
    ]),
  );
  const viewFields: StandaloneViewFieldManifest[] = [];
  const decideViewChild = createChildDecider<FlatViewChild>({
    coverage,
    parentMetadataName: 'view',
    parentStatusByUniversalIdentifier: parentViewStatusByUniversalIdentifier,
    getParentUniversalIdentifier: ({ viewUniversalIdentifier }) =>
      viewUniversalIdentifier,
  });
  const childrenOf = (
    viewUniversalIdentifier: string,
  ): ViewChildren | undefined =>
    childrenByViewUniversalIdentifier.get(viewUniversalIdentifier);

  for (const flatViewField of sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatViewFieldMaps,
  )) {
    const decision = decideViewChild({
      metadataName: 'viewField',
      flatEntity: flatViewField,
      isEngineDerived: flatViewField.isSystemSideEffect,
      unsupportedReason:
        getUnexportedViewFieldGroupReason({
          viewFieldGroupUniversalIdentifier:
            flatViewField.viewFieldGroupUniversalIdentifier,
          applicationAllFlatEntityMaps,
          parentViewStatusByUniversalIdentifier,
        }) ??
        getUnresolvableFieldReason({
          metadataName: 'viewField',
          fieldMetadataUniversalIdentifier:
            flatViewField.fieldMetadataUniversalIdentifier,
          allFlatEntityMaps,
        }),
      canStandAlone: true,
    });
    const conditionalAvailabilityFields = listConditionalAvailabilityFields({
      lookup: {
        objectMaps: [allFlatEntityMaps.flatObjectMetadataMaps],
        fieldMaps: [allFlatEntityMaps.flatFieldMetadataMaps],
      },
      objectUniversalIdentifier:
        allFlatEntityMaps.flatViewMaps.byUniversalIdentifier[
          flatViewField.viewUniversalIdentifier
        ]?.objectMetadataUniversalIdentifier,
    });

    if (decision === 'nested') {
      childrenOf(flatViewField.viewUniversalIdentifier)?.fields.push(
        fromFlatViewFieldToViewFieldManifest({
          flatViewField,
          conditionalAvailabilityFields,
        }),
      );
    } else if (decision === 'standalone') {
      viewFields.push(
        fromFlatViewFieldToStandaloneViewFieldManifest({
          flatViewField,
          conditionalAvailabilityFields,
        }),
      );
    }
  }

  forEachNestedChild({
    decideChild: decideViewChild,
    metadataName: 'viewFieldGroup',
    flatEntityMaps: applicationAllFlatEntityMaps.flatViewFieldGroupMaps,
    isEngineDerived: ({ isSystemSideEffect }) => isSystemSideEffect,
    onNested: (flatViewFieldGroup) =>
      childrenOf(flatViewFieldGroup.viewUniversalIdentifier)?.fieldGroups.push(
        fromFlatViewFieldGroupToViewFieldGroupManifest({ flatViewFieldGroup }),
      ),
  });

  forEachNestedChild({
    decideChild: decideViewChild,
    metadataName: 'viewFilterGroup',
    flatEntityMaps: applicationAllFlatEntityMaps.flatViewFilterGroupMaps,
    onNested: (flatViewFilterGroup) =>
      childrenOf(
        flatViewFilterGroup.viewUniversalIdentifier,
      )?.filterGroups.push(
        fromFlatViewFilterGroupToViewFilterGroupManifest({
          flatViewFilterGroup,
        }),
      ),
  });

  forEachNestedChild({
    decideChild: decideViewChild,
    metadataName: 'viewFilter',
    flatEntityMaps: applicationAllFlatEntityMaps.flatViewFilterMaps,
    getUnsupportedReason: (flatViewFilter) =>
      getUnsupportedViewFilterReason({ flatViewFilter, allFlatEntityMaps }),
    onNested: (flatViewFilter) =>
      childrenOf(flatViewFilter.viewUniversalIdentifier)?.filters.push(
        fromFlatViewFilterToViewFilterManifest({ flatViewFilter }),
      ),
  });

  forEachNestedChild({
    decideChild: decideViewChild,
    metadataName: 'viewGroup',
    flatEntityMaps: applicationAllFlatEntityMaps.flatViewGroupMaps,
    onNested: (flatViewGroup) =>
      childrenOf(flatViewGroup.viewUniversalIdentifier)?.groups.push(
        fromFlatViewGroupToViewGroupManifest({ flatViewGroup }),
      ),
  });

  forEachNestedChild({
    decideChild: decideViewChild,
    metadataName: 'viewSort',
    flatEntityMaps: applicationAllFlatEntityMaps.flatViewSortMaps,
    getUnsupportedReason: ({ fieldMetadataUniversalIdentifier }) =>
      getUnresolvableFieldReason({
        metadataName: 'viewSort',
        fieldMetadataUniversalIdentifier,
        allFlatEntityMaps,
      }),
    onNested: (flatViewSort) =>
      childrenOf(flatViewSort.viewUniversalIdentifier)?.sorts.push(
        fromFlatViewSortToViewSortManifest({ flatViewSort }),
      ),
  });

  const views = exportedFlatViews.map((flatView) => {
    coverage.addExported('view', flatView);

    return fromFlatViewToViewManifest({
      flatView,
      children: childrenOf(flatView.universalIdentifier),
    });
  });

  viewFields.sort(compareByUniversalIdentifier);

  return { views, viewFields, coverage: coverage.entries };
};
