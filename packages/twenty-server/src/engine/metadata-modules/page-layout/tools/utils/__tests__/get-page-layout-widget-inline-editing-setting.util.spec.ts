import { PageLayoutType } from 'twenty-shared/types';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { getPageLayoutWidgetInlineEditingSetting } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-inline-editing-setting.util';

describe('getPageLayoutWidgetInlineEditingSetting', () => {
  it.each([
    [undefined, true],
    ['', true],
    ['6c80e216-2efc-42d2-b9f0-36fe8493741b', null],
  ] as const)(
    'handles a record table with view ID %j and no readable view',
    (viewId, expected) => {
      expect(
        getPageLayoutWidgetInlineEditingSetting({
          configuration: {
            configurationType: WidgetConfigurationType.RECORD_TABLE,
            viewId,
          },
          view: null,
          pageLayoutType: PageLayoutType.RECORD_PAGE,
        }),
      ).toBe(expected);
    },
  );
});
