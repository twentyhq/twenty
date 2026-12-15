import { Test } from '@nestjs/testing';

import {
  AggregateOperations,
  FieldMetadataType,
  PageLayoutTabLayoutMode,
  RelationType,
  WidgetType,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { PageLayoutFilterBindingReadService } from 'src/engine/metadata-modules/page-layout-filter/services/page-layout-filter-binding-read.service';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const activeMetadata = {
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'application',
  workspaceId: 'workspace-id',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  deletedAt: null,
  isActive: true,
  overrides: null,
};

const filter: FlatPageLayoutFilter = {
  ...activeMetadata,
  id: 'filter-id',
  universalIdentifier: 'filter',
  pageLayoutId: 'layout-id',
  pageLayoutUniversalIdentifier: 'layout',
  fieldMetadataId: null,
  fieldMetadataUniversalIdentifier: null,
  targetObjectMetadataId: null,
  targetObjectMetadataUniversalIdentifier: null,
  type: 'DATE',
  label: 'Reporting period',
  position: 0,
  defaultValue: null,
  icon: null,
};

const tab: FlatPageLayoutTab = {
  ...activeMetadata,
  id: 'tab-id',
  universalIdentifier: 'tab',
  pageLayoutId: 'layout-id',
  pageLayoutUniversalIdentifier: 'layout',
  widgetIds: ['widget-id'],
  widgetUniversalIdentifiers: ['widget'],
  title: 'Overview',
  position: 0,
  icon: null,
  layoutMode: PageLayoutTabLayoutMode.GRID,
  conditionalAvailability: null,
  isSystemSideEffect: false,
};

const widget: FlatPageLayoutWidget = {
  ...activeMetadata,
  id: 'widget-id',
  universalIdentifier: 'widget',
  pageLayoutTabId: tab.id,
  pageLayoutTabUniversalIdentifier: tab.universalIdentifier,
  objectMetadataId: 'task-id',
  objectMetadataUniversalIdentifier: 'task',
  type: WidgetType.GRAPH,
  title: 'Tasks',
  position: null,
  configuration: {
    configurationType: WidgetConfigurationType.AGGREGATE_CHART,
    aggregateOperation: AggregateOperations.COUNT,
    aggregateFieldMetadataId: 'task-id-field-id',
  },
  universalConfiguration: {
    configurationType: WidgetConfigurationType.AGGREGATE_CHART,
    aggregateOperation: AggregateOperations.COUNT,
    aggregateFieldMetadataUniversalIdentifier: 'task-id-field',
  },
  conditionalDisplay: null,
  conditionalAvailabilityExpression: null,
  conditionalAvailability: null,
  universalOverrides: null,
  isSystemSideEffect: false,
};

const binding: FlatPageLayoutFilterBinding = {
  ...activeMetadata,
  id: 'binding-id',
  universalIdentifier: 'binding',
  pageLayoutFilterId: filter.id,
  pageLayoutFilterUniversalIdentifier: filter.universalIdentifier,
  pageLayoutWidgetId: widget.id,
  pageLayoutWidgetUniversalIdentifier: widget.universalIdentifier,
  fieldMetadataId: 'opportunity-id',
  fieldMetadataUniversalIdentifier: 'opportunity',
  relationTargetFieldMetadataId: 'related-field-id',
  relationTargetFieldMetadataUniversalIdentifier: 'related-field',
  subFieldName: null,
};

const relationField = getFlatFieldMetadataMock({
  id: binding.fieldMetadataId,
  universalIdentifier: binding.fieldMetadataUniversalIdentifier,
  objectMetadataId: 'task-id',
  objectMetadataUniversalIdentifier: 'task',
  type: FieldMetadataType.RELATION,
  relationTargetObjectMetadataUniversalIdentifier: 'opportunity',
  universalSettings: {
    relationType: RelationType.MANY_TO_ONE,
    joinColumnName: 'opportunityId',
  },
});

const createMaps = <T extends { id: string; universalIdentifier: string }>(
  ...entities: T[]
) => ({
  ...createEmptyFlatEntityMaps(),
  byUniversalIdentifier: Object.fromEntries(
    entities.map((entity) => [entity.universalIdentifier, entity]),
  ),
  universalIdentifierById: Object.fromEntries(
    entities.map((entity) => [entity.id, entity.universalIdentifier]),
  ),
});

describe('PageLayoutFilterBindingReadService', () => {
  it.each([
    {
      targetType: FieldMetadataType.DATE_TIME,
      expected: { [filter.id]: [binding] },
    },
    { targetType: FieldMetadataType.TEXT, expected: {} },
  ])(
    'filters saved relation bindings with $targetType targets',
    async ({ targetType, expected }) => {
      const targetField = getFlatFieldMetadataMock({
        id: 'related-field-id',
        universalIdentifier: 'related-field',
        objectMetadataId: 'opportunity-object-id',
        objectMetadataUniversalIdentifier: 'opportunity',
        type: targetType,
      });
      const cacheMaps = {
        flatPageLayoutFilterBindingMaps: {
          ...createMaps(binding),
          bindingUniversalIdentifiersByFilterId: {
            [filter.id]: [binding.universalIdentifier],
          },
        },
        flatPageLayoutWidgetMaps: createMaps(widget),
        flatPageLayoutTabMaps: createMaps(tab),
        flatFieldMetadataMaps: createMaps(relationField, targetField),
      } satisfies Partial<AllFlatEntityMaps<true>>;
      const module = await Test.createTestingModule({
        providers: [
          PageLayoutFilterBindingReadService,
          {
            provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
            useValue: {
              getOrRecomputeManyOrAllFlatEntityMaps: jest
                .fn()
                .mockResolvedValue(cacheMaps),
            },
          },
        ],
      }).compile();

      await expect(
        module.get(PageLayoutFilterBindingReadService).findByFilters({
          workspaceId: filter.workspaceId,
          filters: [filter],
        }),
      ).resolves.toEqual(expected);
    },
  );
});
