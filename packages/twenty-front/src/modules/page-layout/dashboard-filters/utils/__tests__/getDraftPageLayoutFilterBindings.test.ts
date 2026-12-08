import { getDraftPageLayoutFilterBindings } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilterBindings';
import { buildDefaultBarChartConfiguration } from '@/page-layout/utils/buildDefaultBarChartConfiguration';
import { WidgetConfigurationType } from '~/generated-metadata/graphql';

const makeChart = (id: string) => ({
  id,
  objectMetadataId: 'opportunity',
  configuration: buildDefaultBarChartConfiguration({}),
});

const savedBindings = [
  { pageLayoutWidgetId: 'pipeline-chart', fieldMetadataId: 'close-date' },
];
const widgets = [makeChart('pipeline-chart'), makeChart('team-chart')];
const recordTable = {
  id: 'record-table',
  objectMetadataId: 'opportunity',
  configuration: {
    __typename: 'RecordTableConfiguration' as const,
    configurationType: WidgetConfigurationType.RECORD_TABLE,
  },
};

describe('getDraftPageLayoutFilterBindings', () => {
  it('should move a saved binding to another date field', () => {
    expect(
      getDraftPageLayoutFilterBindings({
        savedBindings,
        bindingEdits: {
          'pipeline-chart': {
            fieldMetadataId: 'created-at',
            objectMetadataId: 'opportunity',
          },
        },
        widgets,
      }),
    ).toEqual({
      bindings: [
        { pageLayoutWidgetId: 'pipeline-chart', fieldMetadataId: 'created-at' },
      ],
      hasChanges: true,
    });
  });

  it('should report no change when a chart is connected back to its saved field', () => {
    expect(
      getDraftPageLayoutFilterBindings({
        savedBindings,
        bindingEdits: {
          'pipeline-chart': {
            fieldMetadataId: 'close-date',
            objectMetadataId: 'opportunity',
          },
        },
        widgets,
      }),
    ).toEqual({ bindings: savedBindings, hasChanges: false });
  });

  it('should ignore a binding whose chart was removed, changed object or is no longer a date filter chart', () => {
    expect(
      getDraftPageLayoutFilterBindings({
        savedBindings: [],
        bindingEdits: {
          'removed-chart': {
            fieldMetadataId: 'close-date',
            objectMetadataId: 'opportunity',
          },
          'company-chart': {
            fieldMetadataId: 'close-date',
            objectMetadataId: 'opportunity',
          },
          'rich-text': {
            fieldMetadataId: 'close-date',
            objectMetadataId: 'opportunity',
          },
        },
        widgets: [
          { ...makeChart('company-chart'), objectMetadataId: 'company' },
          {
            id: 'rich-text',
            objectMetadataId: 'opportunity',
            configuration: {
              __typename: 'StandaloneRichTextConfiguration',
              configurationType: WidgetConfigurationType.STANDALONE_RICH_TEXT,
              body: {},
            },
          },
        ],
      }),
    ).toEqual({ bindings: [], hasChanges: false });
  });

  it('should keep a saved binding on any active widget and drop one whose widget was removed without reporting a change', () => {
    expect(
      getDraftPageLayoutFilterBindings({
        savedBindings: [
          ...savedBindings,
          {
            pageLayoutWidgetId: 'removed-chart',
            fieldMetadataId: 'close-date',
          },
          { pageLayoutWidgetId: 'record-table', fieldMetadataId: 'close-date' },
        ],
        bindingEdits: {},
        widgets: [...widgets, recordTable],
      }),
    ).toEqual({
      bindings: [
        ...savedBindings,
        { pageLayoutWidgetId: 'record-table', fieldMetadataId: 'close-date' },
      ],
      hasChanges: false,
    });
  });

  it('should move a saved binding on a widget that is not a chart to another date field', () => {
    expect(
      getDraftPageLayoutFilterBindings({
        savedBindings: [
          { pageLayoutWidgetId: 'record-table', fieldMetadataId: 'close-date' },
        ],
        bindingEdits: {
          'record-table': {
            fieldMetadataId: 'created-at',
            objectMetadataId: 'opportunity',
          },
        },
        widgets: [recordTable],
      }),
    ).toEqual({
      bindings: [
        { pageLayoutWidgetId: 'record-table', fieldMetadataId: 'created-at' },
      ],
      hasChanges: true,
    });
  });
});
