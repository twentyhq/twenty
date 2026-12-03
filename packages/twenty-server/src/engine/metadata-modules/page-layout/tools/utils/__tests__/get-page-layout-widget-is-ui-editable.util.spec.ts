import { PageLayoutType } from 'twenty-shared/types';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { getPageLayoutWidgetIsUIEditable } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-is-ui-editable.util';

describe('getPageLayoutWidgetIsUIEditable', () => {
  it.each([
    [undefined, true],
    ['', true],
    ['6c80e216-2efc-42d2-b9f0-36fe8493741b', null],
  ] as const)(
    'handles a record table with view ID %j and no readable view',
    (viewId, expected) => {
      expect(
        getPageLayoutWidgetIsUIEditable({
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
