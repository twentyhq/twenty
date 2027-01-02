import { isWidgetConfigurationOfType } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfType';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  type AggregateChartConfiguration,
  type BarChartConfiguration,
  type LineChartConfiguration,
  type PieChartConfiguration,
} from '~/generated-metadata/graphql';

type GraphConfigurationByTypename = {
  AggregateChartConfiguration: AggregateChartConfiguration;
  BarChartConfiguration: BarChartConfiguration;
  LineChartConfiguration: LineChartConfiguration;
  PieChartConfiguration: PieChartConfiguration;
};

type AssertGraphWidgetOfTypeOrThrow = <
  TTypename extends keyof GraphConfigurationByTypename,
>(
  widget: PageLayoutWidget,
  typename: TTypename,
) => asserts widget is PageLayoutWidget & {
  objectMetadataId: string;
  configuration: GraphConfigurationByTypename[TTypename];
};

export const assertGraphWidgetOfTypeOrThrow: AssertGraphWidgetOfTypeOrThrow = (
  widget,
  typename,
) => {
  assertIsDefinedOrThrow(
    widget.objectMetadataId,
    new Error(doNotTranslate('Widget objectMetadataId is required')),
  );

  if (!isWidgetConfigurationOfType(widget.configuration, typename)) {
    throw new Error(
      doNotTranslate(
        `Expected ${typename} but got ${widget.configuration?.__typename}`,
      ),
    );
  }
};
