import { getPageLayoutFiltersWithWidgetBinding } from '@/side-panel/pages/page-layout/utils/getPageLayoutFiltersWithWidgetBinding';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const makeDateFilter = ({
  id,
  position,
  widgetIds,
}: {
  id: string;
  position: number;
  widgetIds: string[];
}): PageLayoutFilter => ({
  id,
  type: PageLayoutFilterType.DATE,
  label: id,
  position,
  bindings: widgetIds.map((widgetId) => ({
    id: `${id}-${widgetId}`,
    pageLayoutWidgetId: widgetId,
    fieldMetadataId: 'close-date',
  })),
});

const getWholeFieldBinding = (fieldMetadataId: string) => ({
  fieldMetadataId,
  relationTargetFieldMetadataId: null,
  subFieldName: null,
});

const filters = [
  makeDateFilter({
    id: 'quarter',
    position: 0,
    widgetIds: ['pipeline-chart', 'revenue-chart'],
  }),
  makeDateFilter({ id: 'period', position: 3, widgetIds: ['revenue-chart'] }),
];

const getBindings = (pageLayoutFilters: PageLayoutFilter[]) =>
  pageLayoutFilters.map(({ id, bindings }) => [
    id,
    bindings.map(
      ({ pageLayoutWidgetId, fieldMetadataId }) =>
        `${pageLayoutWidgetId}:${fieldMetadataId}`,
    ),
  ]);

describe('getPageLayoutFiltersWithWidgetBinding', () => {
  it('changes the field of the chart binding and keeps the binding id', () => {
    const result = getPageLayoutFiltersWithWidgetBinding({
      filters,
      savedFilterIds: ['quarter', 'period'],
      filterId: 'quarter',
      widgetId: 'pipeline-chart',
      bindingField: getWholeFieldBinding('created-at'),
    });

    expect(getBindings(result)).toEqual([
      ['quarter', ['pipeline-chart:created-at', 'revenue-chart:close-date']],
      ['period', ['revenue-chart:close-date']],
    ]);
    expect(result[0].bindings[0].id).toBe('quarter-pipeline-chart');
  });

  it('connects the chart to a filter it was not bound to', () => {
    const result = getPageLayoutFiltersWithWidgetBinding({
      filters,
      savedFilterIds: ['quarter', 'period'],
      filterId: 'period',
      widgetId: 'pipeline-chart',
      bindingField: getWholeFieldBinding('created-at'),
    });

    expect(getBindings(result)).toEqual([
      ['quarter', ['pipeline-chart:close-date', 'revenue-chart:close-date']],
      ['period', ['revenue-chart:close-date', 'pipeline-chart:created-at']],
    ]);
  });

  it('creates a date filter after the last one when the filter is new', () => {
    const result = getPageLayoutFiltersWithWidgetBinding({
      filters,
      savedFilterIds: ['quarter', 'period'],
      filterId: 'closing-window',
      widgetId: 'pipeline-chart',
      bindingField: getWholeFieldBinding('close-date'),
      newFilter: {
        label: 'Closing window',
        type: PageLayoutFilterType.DATE,
        defaultValue: {
          operand: ViewFilterOperand.IS_BEFORE,
          value: '2026-12-31',
        },
      },
    });

    expect(result[2]).toMatchObject({
      id: 'closing-window',
      type: PageLayoutFilterType.DATE,
      label: 'Closing window',
      defaultValue: {
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-31',
      },
      fieldMetadataId: null,
      targetObjectMetadataId: null,
      position: 4,
      bindings: [
        { pageLayoutWidgetId: 'pipeline-chart', fieldMetadataId: 'close-date' },
      ],
    });
  });

  it('creates a select filter whose options come from the connected field', () => {
    const result = getPageLayoutFiltersWithWidgetBinding({
      filters,
      savedFilterIds: ['quarter', 'period'],
      filterId: 'stage',
      widgetId: 'pipeline-chart',
      bindingField: getWholeFieldBinding('stage-field'),
      newFilter: { label: 'Stage', type: PageLayoutFilterType.SELECT },
    });

    expect(result[2]).toMatchObject({
      id: 'stage',
      type: PageLayoutFilterType.SELECT,
      label: 'Stage',
      fieldMetadataId: 'stage-field',
      bindings: [
        {
          pageLayoutWidgetId: 'pipeline-chart',
          fieldMetadataId: 'stage-field',
        },
      ],
    });
  });

  it('creates a relation filter on the target object of the connected field', () => {
    const result = getPageLayoutFiltersWithWidgetBinding({
      filters,
      savedFilterIds: ['quarter', 'period'],
      filterId: 'owner',
      widgetId: 'pipeline-chart',
      bindingField: getWholeFieldBinding('owner-field'),
      newFilter: {
        label: 'Owner',
        type: PageLayoutFilterType.RELATION,
        targetObjectMetadataId: 'workspace-member-object',
      },
    });

    expect(result[2]).toMatchObject({
      id: 'owner',
      type: PageLayoutFilterType.RELATION,
      fieldMetadataId: null,
      targetObjectMetadataId: 'workspace-member-object',
      bindings: [
        {
          pageLayoutWidgetId: 'pipeline-chart',
          fieldMetadataId: 'owner-field',
        },
      ],
    });
  });

  it('binds a relation filter through a relation and takes select options from the field it reaches', () => {
    const bindingField = {
      fieldMetadataId: 'company-field',
      relationTargetFieldMetadataId: 'company-stage-field',
      subFieldName: null,
    };
    const result = getPageLayoutFiltersWithWidgetBinding({
      filters,
      savedFilterIds: ['quarter', 'period'],
      filterId: 'company-stage',
      widgetId: 'pipeline-chart',
      bindingField,
      newFilter: { label: 'Company stage', type: PageLayoutFilterType.SELECT },
    });

    expect(result[2]).toMatchObject({
      fieldMetadataId: 'company-stage-field',
      bindings: [{ pageLayoutWidgetId: 'pipeline-chart', ...bindingField }],
    });
  });

  it('clears the relation of a binding moved back to a whole field', () => {
    const [filterThroughRelation] = getPageLayoutFiltersWithWidgetBinding({
      filters,
      savedFilterIds: ['quarter', 'period'],
      filterId: 'quarter',
      widgetId: 'pipeline-chart',
      bindingField: {
        fieldMetadataId: 'company-field',
        relationTargetFieldMetadataId: 'company-created-at',
        subFieldName: null,
      },
    });

    const [result] = getPageLayoutFiltersWithWidgetBinding({
      filters: [filterThroughRelation],
      savedFilterIds: ['quarter'],
      filterId: 'quarter',
      widgetId: 'pipeline-chart',
      bindingField: getWholeFieldBinding('close-date'),
    });

    expect(result.bindings[0]).toMatchObject({
      fieldMetadataId: 'close-date',
      relationTargetFieldMetadataId: null,
    });
  });

  it('keeps a saved filter after its last chart is disconnected', () => {
    const result = getPageLayoutFiltersWithWidgetBinding({
      filters,
      savedFilterIds: ['quarter', 'period'],
      filterId: 'period',
      widgetId: 'revenue-chart',
      bindingField: null,
    });

    expect(getBindings(result)).toEqual([
      ['quarter', ['pipeline-chart:close-date', 'revenue-chart:close-date']],
      ['period', []],
    ]);
  });

  it('drops an unsaved filter once no chart uses it', () => {
    const result = getPageLayoutFiltersWithWidgetBinding({
      filters,
      savedFilterIds: ['quarter'],
      filterId: 'period',
      widgetId: 'revenue-chart',
      bindingField: null,
    });

    expect(getBindings(result)).toEqual([
      ['quarter', ['pipeline-chart:close-date', 'revenue-chart:close-date']],
    ]);
  });

  it('ignores an unknown filter without a new filter', () => {
    expect(
      getPageLayoutFiltersWithWidgetBinding({
        filters,
        savedFilterIds: [],
        filterId: 'unknown',
        widgetId: 'pipeline-chart',
        bindingField: getWholeFieldBinding('close-date'),
      }),
    ).toBe(filters);
  });
});
