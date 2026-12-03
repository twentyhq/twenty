import { getRecordTableWidgetIsUIEditable } from 'twenty-shared/utils';
import {
  PageLayoutType,
  WidgetConfigurationType,
} from '~/generated-metadata/graphql';

describe('getRecordTableWidgetIsUIEditable', () => {
  it('should return the configured value when it is set', () => {
    expect(
      getRecordTableWidgetIsUIEditable({
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          isUIEditable: true,
        },
        pageLayoutType: PageLayoutType.DASHBOARD,
      }),
    ).toBe(true);
  });

  it('should default to editable on record pages when the property is absent', () => {
    expect(
      getRecordTableWidgetIsUIEditable({
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
        },
        pageLayoutType: PageLayoutType.RECORD_PAGE,
      }),
    ).toBe(true);
  });

  it('should default to read-only on dashboards when the property is absent', () => {
    expect(
      getRecordTableWidgetIsUIEditable({
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
        },
        pageLayoutType: PageLayoutType.DASHBOARD,
      }),
    ).toBe(false);
  });

  it('should preserve an explicit false', () => {
    expect(
      getRecordTableWidgetIsUIEditable({
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          isUIEditable: false,
        },
        pageLayoutType: PageLayoutType.RECORD_PAGE,
      }),
    ).toBe(false);
  });

  it('should return false when there is no configuration', () => {
    expect(
      getRecordTableWidgetIsUIEditable({
        configuration: undefined,
        pageLayoutType: PageLayoutType.RECORD_PAGE,
      }),
    ).toBe(false);
  });

  it('should return false for a configuration of another type', () => {
    expect(
      getRecordTableWidgetIsUIEditable({
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
        },
        pageLayoutType: PageLayoutType.RECORD_PAGE,
      }),
    ).toBe(false);
  });
});
