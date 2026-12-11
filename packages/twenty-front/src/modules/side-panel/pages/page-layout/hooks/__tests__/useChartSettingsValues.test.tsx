import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';

import { type ChartConfiguration } from '@/side-panel/pages/page-layout/types/ChartConfiguration';
import { CHART_CONFIGURATION_SETTING_IDS } from '@/side-panel/pages/page-layout/types/ChartConfigurationSettingIds';
import { type TypedBarChartConfiguration } from '@/side-panel/pages/page-layout/types/TypedBarChartConfiguration';
import { type TypedPieChartConfiguration } from '@/side-panel/pages/page-layout/types/TypedPieChartConfiguration';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';
import {
  AggregateOperations,
  AxisNameDisplay,
  BarChartGroupMode,
  BarChartLayout,
  ChartNumberFormat,
  FieldMetadataType,
  GraphOrderBy,
  RelationType,
  ViewFilterOperand,
  WidgetConfigurationType,
} from '~/generated-metadata/graphql';
import { RecordFilterGroupLogicalOperator } from 'twenty-shared/types';
import { useChartSettingsValues } from '@/side-panel/pages/page-layout/hooks/useChartSettingsValues';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

const mockObjectMetadataItem: EnrichedObjectMetadataItem = {
  id: 'obj-1',
  nameSingular: 'company',
  namePlural: 'companies',
  labelSingular: 'Company',
  labelPlural: 'Companies',
  fields: [
    {
      id: 'field-company-name',
      name: 'name',
      label: 'Company Name',
      type: FieldMetadataType.TEXT,
    },
    {
      id: 'field-amount',
      name: 'amount',
      label: 'Amount',
      type: FieldMetadataType.NUMBER,
    },
    {
      id: 'field-stage',
      name: 'stage',
      label: 'Stage',
      type: FieldMetadataType.TEXT,
    },
    {
      id: 'field-full-name',
      name: 'fullName',
      label: 'Full Name',
      type: FieldMetadataType.FULL_NAME,
      subFields: [
        {
          id: 'field-full-name-first',
          name: 'firstName',
          label: 'First Name',
          type: FieldMetadataType.TEXT,
        },
      ],
    },
  ],
} as EnrichedObjectMetadataItem;

const buildBarChartConfiguration = (
  overrides: Partial<TypedBarChartConfiguration>,
): TypedBarChartConfiguration =>
  ({
    __typename: 'BarChartConfiguration',
    aggregateFieldMetadataId: 'field-amount',
    aggregateOperation: AggregateOperations.SUM,
    primaryAxisGroupByFieldMetadataId: 'field-company-name',
    primaryAxisGroupBySubFieldName: null,
    secondaryAxisGroupByFieldMetadataId: null,
    secondaryAxisGroupBySubFieldName: null,
    primaryAxisOrderBy: GraphOrderBy.FIELD_ASC,
    secondaryAxisOrderBy: null,
    axisNameDisplay: AxisNameDisplay.BOTH,
    displayDataLabel: false,
    groupMode: 'GROUPED',
    ...overrides,
  }) as TypedBarChartConfiguration;

const renderUseChartSettingsValues = ({
  configuration,
  connectedDashboardFilterCount,
}: {
  configuration?: ChartConfiguration;
  connectedDashboardFilterCount?: number;
}) => {
  setTestObjectMetadataItemsInMetadataStore(jotaiStore, [
    mockObjectMetadataItem,
  ]);

  return renderHook(
    () =>
      useChartSettingsValues({
        objectMetadataId: mockObjectMetadataItem.id,
        configuration,
        connectedDashboardFilterCount,
      }),
    {
      wrapper: ({ children }) => (
        <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
      ),
    },
  );
};

describe('useChartSettingsValues', () => {
  describe('Vertical bar chart (1D - single grouping)', () => {
    const verticalBarConfig = buildBarChartConfiguration({
      primaryAxisGroupByFieldMetadataId: 'field-company-name',
      secondaryAxisGroupByFieldMetadataId: null,
    });

    it('should return primary field label for DATA_ON_DISPLAY_X', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: verticalBarConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBe('Company Name');
    });

    it('should return aggregate field with operation for DATA_ON_DISPLAY_Y', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: verticalBarConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_Y,
      );

      expect(value).toBe('Amount (Sum)');
    });

    it('should return object label plural for SOURCE', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: verticalBarConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.SOURCE,
      );

      expect(value).toBe('Companies');
    });

    it('should return sort label for SORT_BY_X', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: verticalBarConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.PRIMARY_SORT_BY,
      );

      expect(value).toBeDefined();
      expect(typeof value).toBe('string');
    });

    it('should return displayDataLabel value for DATA_LABELS', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: verticalBarConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_LABELS,
      );

      expect(value).toBe(false);
    });

    it('should return axis name display option for AXIS_NAME', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: verticalBarConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.AXIS_NAME,
      );

      expect(value).toBeDefined();
      expect(typeof value).toBe('string');
    });
  });

  describe('Horizontal bar chart (1D - single grouping)', () => {
    const horizontalBarConfig = buildBarChartConfiguration({
      layout: BarChartLayout.HORIZONTAL,
      primaryAxisGroupByFieldMetadataId: 'field-company-name',
      secondaryAxisGroupByFieldMetadataId: null,
    });

    it('should return SAME primary field label for DATA_ON_DISPLAY_X (no swapping)', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: horizontalBarConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBe('Company Name');
    });

    it('should return SAME aggregate field for DATA_ON_DISPLAY_Y (no swapping)', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: horizontalBarConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_Y,
      );

      expect(value).toBe('Amount (Sum)');
    });

    it('should return SAME sort label for SORT_BY_X (no swapping)', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: horizontalBarConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.PRIMARY_SORT_BY,
      );

      expect(value).toBeDefined();
      expect(typeof value).toBe('string');
    });
  });

  describe('Vertical bar chart (2D - with secondary grouping)', () => {
    const verticalBar2DConfig = buildBarChartConfiguration({
      layout: BarChartLayout.VERTICAL,
      primaryAxisGroupByFieldMetadataId: 'field-company-name',
      secondaryAxisGroupByFieldMetadataId: 'field-stage',
      secondaryAxisOrderBy: GraphOrderBy.FIELD_DESC,
    });

    it('should return primary field label for DATA_ON_DISPLAY_X', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: verticalBar2DConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBe('Company Name');
    });

    it('should return secondary field label for GROUP_BY', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: verticalBar2DConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.GROUP_BY,
      );

      expect(value).toBe('Stage');
    });

    it('should return secondary sort label for SORT_BY_GROUP_BY_FIELD', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: verticalBar2DConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.SORT_BY_GROUP_BY_FIELD,
      );

      expect(value).toBeDefined();
      expect(typeof value).toBe('string');
    });
  });

  describe('Horizontal bar chart (2D - with secondary grouping)', () => {
    const horizontalBar2DConfig = buildBarChartConfiguration({
      layout: BarChartLayout.HORIZONTAL,
      primaryAxisGroupByFieldMetadataId: 'field-company-name',
      secondaryAxisGroupByFieldMetadataId: 'field-stage',
      secondaryAxisOrderBy: GraphOrderBy.FIELD_DESC,
    });

    it('should return SAME primary field for DATA_ON_DISPLAY_X (no swapping)', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: horizontalBar2DConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBe('Company Name');
    });

    it('should return SAME secondary field for GROUP_BY (no swapping)', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: horizontalBar2DConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.GROUP_BY,
      );

      expect(value).toBe('Stage');
    });
  });

  describe('Composite field with subfield', () => {
    const configWithSubField = buildBarChartConfiguration({
      layout: BarChartLayout.VERTICAL,
      primaryAxisGroupByFieldMetadataId: 'field-full-name',
      primaryAxisGroupBySubFieldName: 'firstName',
    });

    it('should return field label with subfield label for DATA_ON_DISPLAY_X', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: configWithSubField,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toContain('Full Name');
      expect(typeof value).toBe('string');
    });
  });

  describe('Stacked bars setting', () => {
    it('should return false when groupMode is GROUPED', () => {
      const config = buildBarChartConfiguration({
        groupMode: BarChartGroupMode.GROUPED,
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.STACKED_BARS,
      );

      expect(value).toBe(false);
    });

    it('should return true when groupMode is STACKED', () => {
      const config = buildBarChartConfiguration({
        groupMode: BarChartGroupMode.STACKED,
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.STACKED_BARS,
      );

      expect(value).toBe(true);
    });
  });

  describe('Filter setting', () => {
    it('counts the dashboard date filters connected to the chart as rules', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: buildBarChartConfiguration({}),
        connectedDashboardFilterCount: 2,
      });

      expect(
        result.current.getChartSettingsValues(
          CHART_CONFIGURATION_SETTING_IDS.FILTER,
        ),
      ).toBe('2 rules');
    });

    it('adds the connected dashboard date filters to the record filter rules', () => {
      const config = buildBarChartConfiguration({
        filter: {
          recordFilterGroups: [
            {
              id: 'root-group',
              logicalOperator: RecordFilterGroupLogicalOperator.AND,
            },
          ],
          recordFilters: [
            {
              id: 'stage-filter',
              fieldMetadataId: 'field-stage',
              operand: ViewFilterOperand.IS,
              value: 'Won',
              recordFilterGroupId: 'root-group',
            },
          ],
        },
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
        connectedDashboardFilterCount: 1,
      });

      expect(
        result.current.getChartSettingsValues(
          CHART_CONFIGURATION_SETTING_IDS.FILTER,
        ),
      ).toBe('2 rules');
    });
  });

  describe('Colors setting', () => {
    it('should return undefined when no color is set', () => {
      const config = buildBarChartConfiguration({});

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.COLORS,
      );

      expect(value).toBeUndefined();
    });

    it('should return capitalized color when color is set', () => {
      const config = buildBarChartConfiguration({
        color: 'blue',
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.COLORS,
      );

      expect(value).toBe('Blue');
    });
  });

  describe('Morph relation group-by', () => {
    // The collapsed morph field's own id is the first target ('field-owner-company');
    // the chart stores the per-target id of the other target ('field-owner-person'),
    // which is only reachable via morphRelations[].sourceFieldMetadata.id.
    const morphObjectMetadataItem: EnrichedObjectMetadataItem = {
      id: 'obj-morph',
      nameSingular: 'opportunity',
      namePlural: 'opportunities',
      labelSingular: 'Opportunity',
      labelPlural: 'Opportunities',
      fields: [
        {
          id: 'field-amount',
          name: 'amount',
          label: 'Amount',
          type: FieldMetadataType.NUMBER,
        },
        {
          id: 'field-owner-company',
          name: 'owner',
          label: 'Owner',
          type: FieldMetadataType.MORPH_RELATION,
          morphRelations: [
            {
              type: RelationType.MANY_TO_ONE,
              sourceFieldMetadata: { id: 'field-owner-company', name: 'owner' },
              targetObjectMetadata: { nameSingular: 'company' },
            },
            {
              type: RelationType.MANY_TO_ONE,
              sourceFieldMetadata: { id: 'field-owner-person', name: 'owner' },
              targetObjectMetadata: { nameSingular: 'person' },
            },
          ],
        },
      ],
    } as EnrichedObjectMetadataItem;

    const renderWithMorphObject = (configuration: ChartConfiguration) => {
      setTestObjectMetadataItemsInMetadataStore(jotaiStore, [
        morphObjectMetadataItem,
      ]);

      return renderHook(
        () =>
          useChartSettingsValues({
            objectMetadataId: morphObjectMetadataItem.id,
            configuration,
          }),
        {
          wrapper: ({ children }) => (
            <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
          ),
        },
      );
    };

    it('should resolve label when grouping by the collapsed morph target', () => {
      const config = buildBarChartConfiguration({
        aggregateFieldMetadataId: 'field-amount',
        primaryAxisGroupByFieldMetadataId: 'field-owner-company',
      });

      const { result } = renderWithMorphObject(config);

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBe('Owner');
    });

    it('should resolve label when grouping by the non-collapsed morph target', () => {
      const config = buildBarChartConfiguration({
        aggregateFieldMetadataId: 'field-amount',
        primaryAxisGroupByFieldMetadataId: 'field-owner-person',
      });

      const { result } = renderWithMorphObject(config);

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBe('Owner');
    });
  });

  describe('No configuration', () => {
    it('should return undefined function when configuration is undefined', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: undefined,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.SOURCE,
      );

      expect(value).toBeUndefined();
    });
  });

  describe('Edge cases - Missing fields', () => {
    it('should handle missing primaryAxisGroupByFieldMetadataId gracefully', () => {
      const config = buildBarChartConfiguration({
        primaryAxisGroupByFieldMetadataId: 'non-existent-field-id',
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBeUndefined();
    });

    it('should handle missing aggregateFieldMetadataId gracefully', () => {
      const config = buildBarChartConfiguration({
        aggregateFieldMetadataId: 'non-existent-aggregate-field',
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_Y,
      );

      expect(value).toBe('');
    });

    it('should handle missing secondaryAxisGroupByFieldMetadataId gracefully', () => {
      const config = buildBarChartConfiguration({
        secondaryAxisGroupByFieldMetadataId: 'non-existent-secondary-field',
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.GROUP_BY,
      );

      expect(value).toBeUndefined();
    });

    it('should handle missing objectMetadataItem gracefully', () => {
      const config = buildBarChartConfiguration({});

      setTestObjectMetadataItemsInMetadataStore(jotaiStore, [
        mockObjectMetadataItem,
      ]);

      const { result } = renderHook(
        () =>
          useChartSettingsValues({
            objectMetadataId: 'non-existent-object-id',
            configuration: config,
          }),
        {
          wrapper: ({ children }) => (
            <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
          ),
        },
      );

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.SOURCE,
      );

      expect(value).toBeUndefined();
    });
  });

  describe('Edge cases - Null/undefined orderBy', () => {
    it('should handle null primaryAxisOrderBy gracefully', () => {
      const config = buildBarChartConfiguration({
        primaryAxisOrderBy: null,
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.PRIMARY_SORT_BY,
      );

      expect(value).toBeUndefined();
    });

    it('should handle null secondaryAxisOrderBy gracefully', () => {
      const config = buildBarChartConfiguration({
        secondaryAxisGroupByFieldMetadataId: 'field-stage',
        secondaryAxisOrderBy: null,
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.SORT_BY_GROUP_BY_FIELD,
      );

      expect(value).toBeUndefined();
    });
  });

  describe('Edge cases - Missing axisNameDisplay', () => {
    it('should handle undefined axisNameDisplay gracefully', () => {
      const config = buildBarChartConfiguration({
        axisNameDisplay: undefined as any,
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.AXIS_NAME,
      );

      expect(value).toBeUndefined();
    });
  });

  describe('Edge cases - Composite field with missing subfield', () => {
    it('should handle composite field without subfield gracefully', () => {
      const config = buildBarChartConfiguration({
        primaryAxisGroupByFieldMetadataId: 'field-full-name',
        primaryAxisGroupBySubFieldName: null,
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBe('Full Name');
    });

    it('should handle invalid subfield name gracefully', () => {
      const config = buildBarChartConfiguration({
        primaryAxisGroupByFieldMetadataId: 'field-full-name',
        primaryAxisGroupBySubFieldName: 'invalidSubField' as any,
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBeDefined();
      expect(typeof value).toBe('string');
    });
  });

  describe('Critical: Proves no swapping occurs', () => {
    it('horizontal bar with NULL secondary should still return primary for DATA_ON_DISPLAY_X', () => {
      const horizontalConfig = buildBarChartConfiguration({
        layout: BarChartLayout.HORIZONTAL,
        primaryAxisGroupByFieldMetadataId: 'field-company-name',
        secondaryAxisGroupByFieldMetadataId: null,
      });

      const { result } = renderUseChartSettingsValues({
        configuration: horizontalConfig,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
      );

      expect(value).toBe('Company Name');
      expect(value).not.toBeUndefined();
    });

    it('should return identical values for all settings regardless of orientation', () => {
      const baseConfig = {
        primaryAxisGroupByFieldMetadataId: 'field-company-name',
        secondaryAxisGroupByFieldMetadataId: 'field-stage',
        aggregateFieldMetadataId: 'field-amount',
        aggregateOperation: AggregateOperations.SUM,
        primaryAxisOrderBy: GraphOrderBy.FIELD_ASC,
        secondaryAxisOrderBy: GraphOrderBy.FIELD_DESC,
        axisNameDisplay: AxisNameDisplay.BOTH,
        displayDataLabel: true,
      };

      const verticalConfig = buildBarChartConfiguration({
        ...baseConfig,
        configurationType: WidgetConfigurationType.BAR_CHART,
        layout: BarChartLayout.VERTICAL,
      });

      const horizontalConfig = buildBarChartConfiguration({
        ...baseConfig,
        configurationType: WidgetConfigurationType.BAR_CHART,
        layout: BarChartLayout.HORIZONTAL,
      });

      const { result: verticalResult } = renderUseChartSettingsValues({
        configuration: verticalConfig,
      });
      const { result: horizontalResult } = renderUseChartSettingsValues({
        configuration: horizontalConfig,
      });

      const settingIds = [
        CHART_CONFIGURATION_SETTING_IDS.SOURCE,
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_X,
        CHART_CONFIGURATION_SETTING_IDS.DATA_ON_DISPLAY_Y,
        CHART_CONFIGURATION_SETTING_IDS.GROUP_BY,
        CHART_CONFIGURATION_SETTING_IDS.PRIMARY_SORT_BY,
        CHART_CONFIGURATION_SETTING_IDS.SORT_BY_GROUP_BY_FIELD,
        CHART_CONFIGURATION_SETTING_IDS.AXIS_NAME,
        CHART_CONFIGURATION_SETTING_IDS.DATA_LABELS,
      ];

      settingIds.forEach((settingId) => {
        const verticalValue =
          verticalResult.current.getChartSettingsValues(settingId);
        const horizontalValue =
          horizontalResult.current.getChartSettingsValues(settingId);

        expect(verticalValue).toEqual(horizontalValue);
      });
    });
  });

  describe('Number format setting', () => {
    it('should return the Full label for FORMAT when numberFormat is set on a bar chart', () => {
      const config = buildBarChartConfiguration({
        numberFormat: ChartNumberFormat.FULL,
      });

      const { result } = renderUseChartSettingsValues({
        configuration: config,
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.FORMAT,
      );

      expect(value).toBe('Full');
    });

    it('should return the default format label for FORMAT when numberFormat is not set', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: buildBarChartConfiguration({}),
      });

      const value = result.current.getChartSettingsValues(
        CHART_CONFIGURATION_SETTING_IDS.FORMAT,
      );

      expect(value).toBe('Short');
    });
  });

  describe('Slice names setting', () => {
    const buildPieChartConfiguration = (
      overrides: Partial<TypedPieChartConfiguration>,
    ): TypedPieChartConfiguration =>
      ({
        __typename: 'PieChartConfiguration',
        configurationType: WidgetConfigurationType.PIE_CHART,
        aggregateFieldMetadataId: 'field-amount',
        aggregateOperation: AggregateOperations.SUM,
        groupByFieldMetadataId: 'field-stage',
        ...overrides,
      }) as TypedPieChartConfiguration;

    it('should return displayCategoryLabel for CATEGORY_LABELS on a pie chart', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: buildPieChartConfiguration({
          displayCategoryLabel: true,
        }),
      });

      expect(
        result.current.getChartSettingsValues(
          CHART_CONFIGURATION_SETTING_IDS.CATEGORY_LABELS,
        ),
      ).toBe(true);
    });

    it('should leave CATEGORY_LABELS unset when the pie chart has no value', () => {
      const { result } = renderUseChartSettingsValues({
        configuration: buildPieChartConfiguration({}),
      });

      expect(
        result.current.getChartSettingsValues(
          CHART_CONFIGURATION_SETTING_IDS.CATEGORY_LABELS,
        ),
      ).toBeUndefined();
    });
  });
});
