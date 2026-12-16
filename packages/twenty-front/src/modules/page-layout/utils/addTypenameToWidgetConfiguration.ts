import { WIDGET_CONFIGURATION_TYPENAME_BY_CONFIGURATION_TYPE } from '@/page-layout/constants/WidgetConfigurationTypenameByConfigurationType';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { isDefined } from 'twenty-shared/utils';

// TypeScript cannot correlate configurationType with __typename across the union
export const addTypenameToWidgetConfiguration = (
  configuration: PageLayoutWidget['configuration'],
): PageLayoutWidget['configuration'] =>
  isDefined(configuration.__typename)
    ? configuration
    : ({
        ...configuration,
        __typename:
          WIDGET_CONFIGURATION_TYPENAME_BY_CONFIGURATION_TYPE[
            configuration.configurationType
          ],
      } as PageLayoutWidget['configuration']);
