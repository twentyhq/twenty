import {
  STANDARD_OBJECTS,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { version as getUuidVersion } from 'uuid';

import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

describe('computeTwentyStandardApplicationAllFlatEntityMaps', () => {
  it('allocates UUIDv7 row IDs for standard metadata and nested index fields', () => {
    const { allFlatEntityMaps, idByUniversalIdentifierByMetadataName } =
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now: '2024-01-01T00:00:00.000Z',
        workspaceId: '20202020-1111-4111-8111-111111111111',
        twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
        isWorkspaceCreation: true,
      });

    const rowIds = Object.values(idByUniversalIdentifierByMetadataName)
      .filter(isDefined)
      .flatMap((ids) => Object.values(ids));

    expect(new Set(rowIds.map(getUuidVersion))).toEqual(new Set([7]));

    const indexes = Object.values(
      allFlatEntityMaps.flatIndexMaps.byUniversalIdentifier,
    ).filter(isDefined);

    for (const index of indexes) {
      for (const field of index.flatIndexFieldMetadatas) {
        expect(getUuidVersion(field.id)).toBe(7);
        expect(field.indexMetadataId).toBe(index.id);
      }
    }
  });

  it('seeds Owner and Creation date filters on My First Dashboard bound to its opportunity charts', () => {
    const { allFlatEntityMaps } =
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now: '2024-01-01T00:00:00.000Z',
        workspaceId: '20202020-1111-4111-8111-111111111111',
        twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
        isWorkspaceCreation: true,
      });

    const myFirstDashboard =
      allFlatEntityMaps.flatPageLayoutMaps.byUniversalIdentifier[
        STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.myFirstDashboard
          .universalIdentifier
      ];
    const workspaceMemberObject =
      allFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.workspaceMember.universalIdentifier
      ];
    const opportunityFields = allFlatEntityMaps.flatFieldMetadataMaps;
    const getFieldId = (universalIdentifier: string) =>
      opportunityFields.byUniversalIdentifier[universalIdentifier]?.id;

    const filters = Object.values(
      allFlatEntityMaps.flatPageLayoutFilterMaps.byUniversalIdentifier,
    ).filter(isDefined);

    expect(
      filters.map(
        ({
          label,
          type,
          pageLayoutId,
          targetObjectMetadataId,
          defaultValue,
        }) => ({
          label,
          type,
          pageLayoutId,
          targetObjectMetadataId,
          defaultValue,
        }),
      ),
    ).toEqual([
      {
        label: 'Owner',
        type: 'RELATION',
        pageLayoutId: myFirstDashboard?.id,
        targetObjectMetadataId: workspaceMemberObject?.id,
        defaultValue: null,
      },
      {
        label: 'Creation date',
        type: 'DATE',
        pageLayoutId: myFirstDashboard?.id,
        targetObjectMetadataId: null,
        defaultValue: null,
      },
    ]);

    const bindings = Object.values(
      allFlatEntityMaps.flatPageLayoutFilterBindingMaps.byUniversalIdentifier,
    ).filter(isDefined);
    const filterLabelById = new Map(
      filters.map(({ id, label }) => [id, label]),
    );
    const widgetMaps = allFlatEntityMaps.flatPageLayoutWidgetMaps;

    expect(
      bindings.map((binding) => {
        const widget =
          widgetMaps.byUniversalIdentifier[
            binding.pageLayoutWidgetUniversalIdentifier
          ];

        return {
          filter: filterLabelById.get(binding.pageLayoutFilterId),
          widget:
            widget?.id === binding.pageLayoutWidgetId
              ? widget.title
              : undefined,
          fieldMetadataId: binding.fieldMetadataId,
        };
      }),
    ).toEqual([
      ...[
        'Deals by Company',
        'Pipeline Value by Stage',
        'Revenue Timeline',
        'Opportunities by Owner',
        'Deals created this month',
        'Deal value created this month',
      ].map((widget) => ({
        filter: 'Owner',
        widget,
        fieldMetadataId: getFieldId(
          STANDARD_OBJECTS.opportunity.fields.owner.universalIdentifier,
        ),
      })),
      ...[
        'Deals by Company',
        'Pipeline Value by Stage',
        'Revenue Timeline',
        'Opportunities by Owner',
      ].map((widget) => ({
        filter: 'Creation date',
        widget,
        fieldMetadataId: getFieldId(
          STANDARD_OBJECTS.opportunity.fields.createdAt.universalIdentifier,
        ),
      })),
    ]);
  });
});
