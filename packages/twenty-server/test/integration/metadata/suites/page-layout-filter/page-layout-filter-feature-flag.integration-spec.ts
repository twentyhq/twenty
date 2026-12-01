import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { createOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/create-one-page-layout-filter.util';
import { destroyOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/destroy-one-page-layout-filter.util';
import { findPageLayoutFilters } from 'test/integration/metadata/suites/page-layout-filter/utils/find-page-layout-filters.util';
import { updateOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/update-one-page-layout-filter.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { FeatureFlagKey, PageLayoutType } from 'twenty-shared/types';

describe('Page layout filter mutations when the dashboard filters flag is off', () => {
  const testEntityIds = {
    pageLayoutId: '',
    pageLayoutFilterId: '',
    companyNameFieldMetadataId: '',
  };

  beforeAll(async () => {
    const { data } = await createOnePageLayout({
      expectToFail: false,
      input: {
        name: 'Dashboard For Filter Feature Flag',
        type: PageLayoutType.DASHBOARD,
      },
    });

    testEntityIds.pageLayoutId = data.createPageLayout.id;

    testEntityIds.companyNameFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: await findObjectMetadataIdByName('company'),
      fieldName: 'name',
    });

    const { data: filterData } = await createOnePageLayoutFilter({
      expectToFail: false,
      input: {
        label: 'Company name',
        pageLayoutId: testEntityIds.pageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
      },
    });

    testEntityIds.pageLayoutFilterId = filterData.createPageLayoutFilter.id;

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
      value: false,
      expectToFail: false,
    });
  });

  afterAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
      value: true,
      expectToFail: false,
    });
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: testEntityIds.pageLayoutId },
    });
  });

  it('should refuse createPageLayoutFilter', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        label: 'Refused filter',
        pageLayoutId: testEntityIds.pageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
      },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('should refuse updatePageLayoutFilter', async () => {
    const { errors } = await updateOnePageLayoutFilter({
      expectToFail: true,
      input: {
        id: testEntityIds.pageLayoutFilterId,
        label: 'Refused label',
      },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('should refuse destroyPageLayoutFilter', async () => {
    const { errors } = await destroyOnePageLayoutFilter({
      expectToFail: true,
      input: { id: testEntityIds.pageLayoutFilterId },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('should still read page layout filters', async () => {
    const { data } = await findPageLayoutFilters({
      expectToFail: false,
      input: { pageLayoutId: testEntityIds.pageLayoutId },
    });

    expect(data.getPageLayoutFilters).toMatchObject([
      { id: testEntityIds.pageLayoutFilterId, label: 'Company name' },
    ]);
  });
});
