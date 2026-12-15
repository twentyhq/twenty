import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { updateOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout.util';
import { updateOnePageLayoutWithTabsAndWidgetsQueryFactory } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets-query-factory.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import {
  FeatureFlagKey,
  PageLayoutType,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/enums/page-layout-filter-type.enum';

const PAGE_LAYOUT_FILTER_FIELDS = `
  name
  filters {
    id
    label
    type
    position
    icon
    defaultValue {
      operand
      value
    }
  }
`;

describe('Page layout filters', () => {
  let pageLayoutId: string;
  let tabId: string;

  const getLayoutInput = () => ({
    id: pageLayoutId,
    name: 'Dashboard with date filters',
    type: PageLayoutType.DASHBOARD,
    objectMetadataId: null,
    tabs: [{ id: tabId, title: 'Overview', position: 0, widgets: [] }],
  });

  const createDateFilter = ({
    label,
    position,
  }: {
    label: string;
    position: number;
  }) => ({
    id: v4(),
    label,
    position,
    type: PageLayoutFilterType.DATE,
    icon: null,
    defaultValue: null,
  });

  beforeEach(async () => {
    const { data } = await createOnePageLayout({
      input: {
        name: 'Dashboard with date filters',
        type: PageLayoutType.DASHBOARD,
      },
      gqlFields: 'id',
    });

    pageLayoutId = data.createPageLayout.id;
    tabId = v4();
  });

  afterEach(async () => {
    if (isDefined(pageLayoutId)) {
      await destroyOnePageLayout({ input: { id: pageLayoutId } });
    }
  });

  it('saves, updates, preserves and clears dashboard filters through the layout', async () => {
    const dateRangeFilter = {
      ...createDateFilter({ label: 'Date range', position: 0 }),
      defaultValue: {
        operand: ViewFilterOperand.IS_BETWEEN,
        value: JSON.stringify({ start: '2026-01-01', end: '2026-01-31' }),
      },
    };
    const dateFilter = createDateFilter({ label: 'Created date', position: 1 });

    const created = await updateOnePageLayoutWithTabsAndWidgets({
      input: { ...getLayoutInput(), filters: [dateFilter, dateRangeFilter] },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
    });

    expect(created.errors).toBeUndefined();
    expect(created.data.updatePageLayoutWithTabsAndWidgets.filters).toEqual([
      dateRangeFilter,
      dateFilter,
    ]);

    const reloaded = await findOnePageLayout({
      input: { id: pageLayoutId },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
    });

    expect(reloaded.errors).toBeUndefined();
    expect(reloaded.data.getPageLayout?.filters).toEqual([
      dateRangeFilter,
      dateFilter,
    ]);

    const updatedFilter = {
      ...dateRangeFilter,
      label: 'Reporting period',
      defaultValue: null,
    };
    const updated = await updateOnePageLayoutWithTabsAndWidgets({
      input: { ...getLayoutInput(), filters: [updatedFilter] },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
    });

    expect(updated.errors).toBeUndefined();
    expect(updated.data.updatePageLayoutWithTabsAndWidgets.filters).toEqual([
      updatedFilter,
    ]);

    const preserved = await updateOnePageLayoutWithTabsAndWidgets({
      input: { ...getLayoutInput(), name: 'Renamed dashboard' },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
    });

    expect(preserved.errors).toBeUndefined();
    expect(preserved.data.updatePageLayoutWithTabsAndWidgets).toEqual({
      name: 'Renamed dashboard',
      filters: [updatedFilter],
    });

    const renamed = await updateOnePageLayout({
      input: { id: pageLayoutId, name: 'Renamed in the layout API' },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
    });

    expect(renamed.errors).toBeUndefined();
    expect(renamed.data.updatePageLayout).toEqual({
      name: 'Renamed in the layout API',
      filters: [updatedFilter],
    });

    const cleared = await updateOnePageLayoutWithTabsAndWidgets({
      input: { ...getLayoutInput(), filters: [] },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
    });

    expect(cleared.errors).toBeUndefined();
    expect(cleared.data.updatePageLayoutWithTabsAndWidgets.filters).toEqual([]);

    const reloadedAfterClear = await findOnePageLayout({
      input: { id: pageLayoutId },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
    });

    expect(reloadedAfterClear.errors).toBeUndefined();
    expect(reloadedAfterClear.data.getPageLayout?.filters).toEqual([]);
  });

  it('rejects an explicit null filter list', async () => {
    const request = updateOnePageLayoutWithTabsAndWidgetsQueryFactory({
      input: getLayoutInput(),
    });

    const { body } = await makeMetadataApiRequest({
      ...request,
      variables: {
        ...request.variables,
        input: { ...request.variables.input, filters: null },
      },
    });

    expect(body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('allows a workspace member to read filters and requires LAYOUTS to edit them', async () => {
    const filter = createDateFilter({ label: 'Visible date', position: 0 });
    const created = await updateOnePageLayoutWithTabsAndWidgets({
      input: { ...getLayoutInput(), filters: [filter] },
    });

    expect(created.errors).toBeUndefined();

    const read = await findOnePageLayout({
      input: { id: pageLayoutId },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(read.errors).toBeUndefined();
    expect(read.data.getPageLayout?.filters).toEqual([filter]);

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: { ...getLayoutInput(), filters: [] },
      expectToFail: true,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
  });

  it('hides filters while the flag is off and allows saves that omit filters', async () => {
    const filter = createDateFilter({ label: 'Reporting date', position: 0 });
    const created = await updateOnePageLayoutWithTabsAndWidgets({
      input: { ...getLayoutInput(), filters: [filter] },
    });

    expect(created.errors).toBeUndefined();

    const featureFlag = FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED;

    try {
      await updateFeatureFlag({
        featureFlag,
        value: false,
        expectToFail: false,
      });

      const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
        input: { ...getLayoutInput(), filters: [] },
        expectToFail: true,
      });

      expect(errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

      const savedWithoutFilters = await updateOnePageLayoutWithTabsAndWidgets({
        input: { ...getLayoutInput(), name: 'Edited with filters disabled' },
        gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
      });

      expect(savedWithoutFilters.errors).toBeUndefined();
      expect(
        savedWithoutFilters.data.updatePageLayoutWithTabsAndWidgets,
      ).toEqual({
        name: 'Edited with filters disabled',
        filters: [],
      });
    } finally {
      await updateFeatureFlag({
        featureFlag,
        value: true,
        expectToFail: false,
      });
    }

    const restored = await findOnePageLayout({
      input: { id: pageLayoutId },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
    });

    expect(restored.errors).toBeUndefined();
    expect(restored.data.getPageLayout?.filters).toEqual([filter]);
  });

  it('does not save the layout when its filter default is invalid', async () => {
    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(),
        name: 'Invalid layout edit',
        filters: [
          {
            ...createDateFilter({ label: 'Invalid date', position: 0 }),
            defaultValue: {
              operand: ViewFilterOperand.IS_BETWEEN,
              value: 'invalid',
            },
          },
        ],
      },
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(errors?.[0]?.extensions?.code).toBe('METADATA_VALIDATION_FAILED');

    const reloaded = await findOnePageLayout({
      input: { id: pageLayoutId },
      gqlFields: PAGE_LAYOUT_FILTER_FIELDS,
    });

    expect(reloaded.errors).toBeUndefined();
    expect(reloaded.data.getPageLayout).toEqual({
      name: getLayoutInput().name,
      filters: [],
    });
  });
});
