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

describe('getDraftPageLayoutFilterBindings', () => {
  it('should keep the saved bindings when nothing was edited', () => {
    expect(
      getDraftPageLayoutFilterBindings({
        savedBindings,
        bindingEdits: {},
        widgets,
      }),
    ).toEqual({ bindings: savedBindings, hasChanges: false });
  });

  it('should add a binding for a newly connected chart', () => {
    expect(
      getDraftPageLayoutFilterBindings({
        savedBindings,
        bindingEdits: {
          'team-chart': {
            fieldMetadataId: 'created-at',
            objectMetadataId: 'opportunity',
          },
        },
        widgets,
      }),
    ).toEqual({
      bindings: [
        ...savedBindings,
        { pageLayoutWidgetId: 'team-chart', fieldMetadataId: 'created-at' },
      ],
      hasChanges: true,
    });
  });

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

  it('should remove the binding of a disconnected chart', () => {
    expect(
      getDraftPageLayoutFilterBindings({
        savedBindings,
        bindingEdits: { 'pipeline-chart': null },
        widgets,
      }),
    ).toEqual({ bindings: [], hasChanges: true });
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
});
