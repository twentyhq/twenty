import { isDefined } from 'twenty-shared/utils';

import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { resolveRecordFilterFieldPath } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/resolve-record-filter-field-path.util';

const WORKSPACE_ID = '20202020-1111-4111-8111-111111111111';
const TWENTY_STANDARD_APPLICATION_ID = '20202020-2222-4222-8222-222222222222';
const NOW = '2024-01-01T00:00:00.000Z';

describe.each([false, true])(
  'Standard view filter field paths (workspace creation: %s)',
  (isWorkspaceCreation) => {
    const { flatViewFilterMaps, flatViewMaps, flatFieldMetadataMaps } =
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now: NOW,
        workspaceId: WORKSPACE_ID,
        twentyStandardApplicationId: TWENTY_STANDARD_APPLICATION_ID,
        isWorkspaceCreation,
      }).allFlatEntityMaps;

    it('only filters on paths the query can follow', () => {
      const flatViewFilters = Object.values(
        flatViewFilterMaps.byUniversalIdentifier,
      ).filter(isDefined);

      const invalidFieldPaths = flatViewFilters.flatMap((flatViewFilter) => {
        const flatView =
          flatViewMaps.byUniversalIdentifier[
            flatViewFilter.viewUniversalIdentifier
          ];
        const flatFieldMetadata =
          flatFieldMetadataMaps.byUniversalIdentifier[
            flatViewFilter.fieldMetadataUniversalIdentifier
          ];

        if (!isDefined(flatView) || !isDefined(flatFieldMetadata)) {
          return [`${flatViewFilter.universalIdentifier}: missing reference`];
        }

        const fieldPath = resolveRecordFilterFieldPath({
          flatFieldMetadata,
          objectMetadataUniversalIdentifier:
            flatView.objectMetadataUniversalIdentifier,
          relationTargetFieldMetadataUniversalIdentifier:
            flatViewFilter.relationTargetFieldMetadataUniversalIdentifier,
          flatFieldMetadataMaps,
        });

        return 'failureReason' in fieldPath
          ? [
              `${flatView.name} ${flatFieldMetadata.name}: ${fieldPath.failureReason}`,
            ]
          : [];
      });

      expect(flatViewFilters.length).toBeGreaterThan(0);
      expect(invalidFieldPaths).toEqual([]);
    });
  },
);
