import { createOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/create-one-page-layout-filter.util';
import { findOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/find-one-page-layout-filter.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { PageLayoutType, ViewFilterOperand } from 'twenty-shared/types';

describe('Page layout filter creation should succeed', () => {
  const testEntityIds = {
    dashboardPageLayoutId: '',
    standalonePageLayoutId: '',
    companyNameFieldMetadataId: '',
    companyCreatedAtFieldMetadataId: '',
  };

  beforeAll(async () => {
    const { data: dashboardData } = await createOnePageLayout({
      expectToFail: false,
      input: {
        name: 'Dashboard For Filter Creation',
        type: PageLayoutType.DASHBOARD,
      },
    });

    testEntityIds.dashboardPageLayoutId = dashboardData.createPageLayout.id;

    const { data: standalonePageData } = await createOnePageLayout({
      expectToFail: false,
      input: {
        name: 'Standalone Page For Filter Creation',
        type: PageLayoutType.STANDALONE_PAGE,
      },
    });

    testEntityIds.standalonePageLayoutId =
      standalonePageData.createPageLayout.id;

    const companyObjectMetadataId = await findObjectMetadataIdByName('company');

    testEntityIds.companyNameFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: companyObjectMetadataId,
      fieldName: 'name',
    });
    testEntityIds.companyCreatedAtFieldMetadataId =
      await findFieldMetadataIdByName({
        objectMetadataId: companyObjectMetadataId,
        fieldName: 'createdAt',
      });
  });

  afterAll(async () => {
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: testEntityIds.dashboardPageLayoutId },
    });
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: testEntityIds.standalonePageLayoutId },
    });
  });

  it('should create a filter on a dashboard with minimal input', async () => {
    const { data } = await createOnePageLayoutFilter({
      expectToFail: false,
      input: {
        label: 'Company name',
        pageLayoutId: testEntityIds.dashboardPageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
      },
    });

    expect(data.createPageLayoutFilter).toMatchObject({
      id: expect.any(String),
      label: 'Company name',
      icon: null,
      position: 0,
      pageLayoutId: testEntityIds.dashboardPageLayoutId,
      fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
      defaultValue: null,
      isActive: true,
      deletedAt: null,
    });

    const { data: findData } = await findOnePageLayoutFilter({
      expectToFail: false,
      input: { id: data.createPageLayoutFilter.id },
    });

    expect(findData.getPageLayoutFilter).toMatchObject({
      id: data.createPageLayoutFilter.id,
      label: 'Company name',
    });
  });

  it('should create a filter with an icon, a position and a default value', async () => {
    const { data } = await createOnePageLayoutFilter({
      expectToFail: false,
      input: {
        label: '  Created   at  ',
        icon: 'IconCalendar',
        position: 3,
        pageLayoutId: testEntityIds.dashboardPageLayoutId,
        fieldMetadataId: testEntityIds.companyCreatedAtFieldMetadataId,
        defaultValue: {
          operand: ViewFilterOperand.IS_AFTER,
          value: '2024-01-01T00:00:00.000Z',
        },
      },
    });

    expect(data.createPageLayoutFilter).toMatchObject({
      label: 'Created at',
      icon: 'IconCalendar',
      position: 3,
      fieldMetadataId: testEntityIds.companyCreatedAtFieldMetadataId,
      defaultValue: {
        operand: ViewFilterOperand.IS_AFTER,
        value: '2024-01-01T00:00:00.000Z',
      },
    });
  });

  it('should create a filter on a standalone page', async () => {
    const { data } = await createOnePageLayoutFilter({
      expectToFail: false,
      input: {
        label: 'Company name',
        pageLayoutId: testEntityIds.standalonePageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
        defaultValue: {
          operand: ViewFilterOperand.CONTAINS,
          value: 'Acme',
        },
      },
    });

    expect(data.createPageLayoutFilter).toMatchObject({
      pageLayoutId: testEntityIds.standalonePageLayoutId,
      defaultValue: {
        operand: ViewFilterOperand.CONTAINS,
        value: 'Acme',
      },
    });
  });

  it('should expose filters on their page layout ordered by position', async () => {
    const { data } = await findOnePageLayout({
      expectToFail: false,
      input: { id: testEntityIds.dashboardPageLayoutId },
      gqlFields: `
        id
        filters {
          label
          position
        }
      `,
    });

    expect(data.getPageLayout?.filters).toEqual([
      { label: 'Company name', position: 0 },
      { label: 'Created at', position: 3 },
    ]);
  });
});
