import { faker } from '@faker-js/faker';
import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { createOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/create-one-page-layout-filter.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { PageLayoutType, ViewFilterOperand } from 'twenty-shared/types';

import { type CreatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/create-page-layout-filter.input';

describe('Page layout filter creation should fail', () => {
  const testEntityIds = {
    dashboardPageLayoutId: '',
    recordPageLayoutId: '',
    companyNameFieldMetadataId: '',
    companyCreatedAtFieldMetadataId: '',
    companyPositionFieldMetadataId: '',
  };

  beforeAll(async () => {
    const { data: dashboardData } = await createOnePageLayout({
      expectToFail: false,
      input: {
        name: 'Dashboard For Filter Creation Failures',
        type: PageLayoutType.DASHBOARD,
      },
    });

    testEntityIds.dashboardPageLayoutId = dashboardData.createPageLayout.id;

    const { data: recordPageData } = await createOnePageLayout({
      expectToFail: false,
      input: {
        name: 'Record Page For Filter Creation Failures',
        type: PageLayoutType.RECORD_PAGE,
      },
    });

    testEntityIds.recordPageLayoutId = recordPageData.createPageLayout.id;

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
    testEntityIds.companyPositionFieldMetadataId =
      await findFieldMetadataIdByName({
        objectMetadataId: companyObjectMetadataId,
        fieldName: 'position',
      });
  });

  afterAll(async () => {
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: testEntityIds.dashboardPageLayoutId },
    });
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: testEntityIds.recordPageLayoutId },
    });
  });

  it('when the page layout is a record page', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        label: 'Company name',
        pageLayoutId: testEntityIds.recordPageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
      },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('when the source field type cannot be filtered', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        label: 'Position',
        pageLayoutId: testEntityIds.dashboardPageLayoutId,
        fieldMetadataId: testEntityIds.companyPositionFieldMetadataId,
      },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('when the default value operand is not supported by the source field', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        label: 'Company name',
        pageLayoutId: testEntityIds.dashboardPageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
        defaultValue: {
          operand: ViewFilterOperand.IS_AFTER,
          value: '2024-01-01T00:00:00.000Z',
        },
      },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('when the default value is not valid for its operand', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        label: 'Created at',
        pageLayoutId: testEntityIds.dashboardPageLayoutId,
        fieldMetadataId: testEntityIds.companyCreatedAtFieldMetadataId,
        defaultValue: {
          operand: ViewFilterOperand.IS_AFTER,
          value: 'not-a-date',
        },
      },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('when the default value is not a string', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        label: 'Company name',
        pageLayoutId: testEntityIds.dashboardPageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
        defaultValue: {
          operand: ViewFilterOperand.CONTAINS,
          value: 42,
        },
      } as unknown as CreatePageLayoutFilterInput,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('when label is missing', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        pageLayoutId: testEntityIds.dashboardPageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
      } as CreatePageLayoutFilterInput,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('when label is empty', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        label: '   ',
        pageLayoutId: testEntityIds.dashboardPageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
      },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('when pageLayoutId references a non-existent layout', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        label: 'Company name',
        pageLayoutId: faker.string.uuid(),
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
      },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });

  it('when fieldMetadataId references a non-existent field', async () => {
    const { errors } = await createOnePageLayoutFilter({
      expectToFail: true,
      input: {
        label: 'Company name',
        pageLayoutId: testEntityIds.dashboardPageLayoutId,
        fieldMetadataId: faker.string.uuid(),
      },
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
  });
});
