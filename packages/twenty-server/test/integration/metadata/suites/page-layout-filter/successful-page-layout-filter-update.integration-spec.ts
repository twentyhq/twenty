import { createOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/create-one-page-layout-filter.util';
import { destroyOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/destroy-one-page-layout-filter.util';
import { updateOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/update-one-page-layout-filter.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { PageLayoutType, ViewFilterOperand } from 'twenty-shared/types';

import { type UpdatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/update-page-layout-filter.input';

type TestContext = {
  input: UpdatePageLayoutFilterInput;
  expected: Record<string, unknown>;
};

const SUCCESSFUL_TEST_CASES: EachTestingContext<TestContext>[] = [
  {
    title: 'update page layout filter label',
    context: {
      input: { label: '  Updated   label ' },
      expected: { label: 'Updated label' },
    },
  },
  {
    title: 'update page layout filter icon',
    context: {
      input: { icon: 'IconBuildingSkyscraper' },
      expected: { icon: 'IconBuildingSkyscraper' },
    },
  },
  {
    title: 'clear page layout filter icon',
    context: {
      input: { icon: null },
      expected: { icon: null },
    },
  },
  {
    title: 'update page layout filter position',
    context: {
      input: { position: 10 },
      expected: { position: 10 },
    },
  },
  {
    title: 'update page layout filter default value',
    context: {
      input: {
        defaultValue: {
          operand: ViewFilterOperand.DOES_NOT_CONTAIN,
          value: 'Airbnb',
        },
      },
      expected: {
        defaultValue: {
          operand: ViewFilterOperand.DOES_NOT_CONTAIN,
          value: 'Airbnb',
        },
      },
    },
  },
  {
    title: 'clear page layout filter default value',
    context: {
      input: { defaultValue: null },
      expected: { defaultValue: null },
    },
  },
  {
    title: 'update several page layout filter properties at once',
    context: {
      input: { label: 'Renamed', position: 2 },
      expected: { label: 'Renamed', position: 2 },
    },
  },
];

describe('Page layout filter update should succeed', () => {
  const testEntityIds = {
    pageLayoutId: '',
    pageLayoutFilterId: '',
    companyNameFieldMetadataId: '',
  };

  beforeAll(async () => {
    const { data } = await createOnePageLayout({
      expectToFail: false,
      input: {
        name: 'Dashboard For Filter Updates',
        type: PageLayoutType.DASHBOARD,
      },
    });

    testEntityIds.pageLayoutId = data.createPageLayout.id;

    testEntityIds.companyNameFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: await findObjectMetadataIdByName('company'),
      fieldName: 'name',
    });
  });

  afterAll(async () => {
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: testEntityIds.pageLayoutId },
    });
  });

  beforeEach(async () => {
    const { data } = await createOnePageLayoutFilter({
      expectToFail: false,
      input: {
        label: 'Original label',
        icon: 'IconFilter',
        pageLayoutId: testEntityIds.pageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
        defaultValue: {
          operand: ViewFilterOperand.CONTAINS,
          value: 'Acme',
        },
      },
    });

    testEntityIds.pageLayoutFilterId = data.createPageLayoutFilter.id;
  });

  afterEach(async () => {
    await destroyOnePageLayoutFilter({
      expectToFail: false,
      input: { id: testEntityIds.pageLayoutFilterId },
    });
  });

  it.each(eachTestingContextFilter(SUCCESSFUL_TEST_CASES))(
    'should $title',
    async ({ context: { input, expected } }) => {
      const { data } = await updateOnePageLayoutFilter({
        expectToFail: false,
        input: {
          id: testEntityIds.pageLayoutFilterId,
          ...input,
        },
      });

      expect(data.updatePageLayoutFilter).toMatchObject({
        id: testEntityIds.pageLayoutFilterId,
        label: 'Original label',
        icon: 'IconFilter',
        position: 0,
        pageLayoutId: testEntityIds.pageLayoutId,
        fieldMetadataId: testEntityIds.companyNameFieldMetadataId,
        defaultValue: {
          operand: ViewFilterOperand.CONTAINS,
          value: 'Acme',
        },
        ...expected,
      });
    },
  );
});
