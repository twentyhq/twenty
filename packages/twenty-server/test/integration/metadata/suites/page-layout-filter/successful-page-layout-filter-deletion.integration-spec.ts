import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { deleteOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { createOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/create-one-page-layout-filter.util';
import { destroyOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/destroy-one-page-layout-filter.util';
import { findOnePageLayoutFilter } from 'test/integration/metadata/suites/page-layout-filter/utils/find-one-page-layout-filter.util';
import { findPageLayoutFilters } from 'test/integration/metadata/suites/page-layout-filter/utils/find-page-layout-filters.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { FieldMetadataType, PageLayoutType } from 'twenty-shared/types';

describe('Page layout filter deletion should succeed', () => {
  const testEntityIds = {
    pageLayoutId: '',
    objectMetadataId: '',
    sourceFieldMetadataId: '',
    otherSourceFieldMetadataId: '',
  };

  beforeAll(async () => {
    const { data } = await createOnePageLayout({
      expectToFail: false,
      input: {
        name: 'Dashboard For Filter Deletions',
        type: PageLayoutType.DASHBOARD,
      },
    });

    testEntityIds.pageLayoutId = data.createPageLayout.id;

    const {
      data: {
        createOneObject: { id: objectMetadataId },
      },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: 'filterSourceObject',
        namePlural: 'filterSourceObjects',
        labelSingular: 'Filter Source Object',
        labelPlural: 'Filter Source Objects',
        icon: 'IconFilter',
        isLabelSyncedWithName: false,
      },
    });

    testEntityIds.objectMetadataId = objectMetadataId;

    const {
      data: {
        createOneField: { id: fieldMetadataId },
      },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'filterSourceField',
        label: 'Filter Source Field',
        type: FieldMetadataType.TEXT,
        objectMetadataId: testEntityIds.objectMetadataId,
        isLabelSyncedWithName: false,
      },
      gqlFields: `id`,
    });

    testEntityIds.sourceFieldMetadataId = fieldMetadataId;

    const {
      data: {
        createOneField: { id: otherFieldMetadataId },
      },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'otherFilterSourceField',
        label: 'Other Filter Source Field',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: testEntityIds.objectMetadataId,
        isLabelSyncedWithName: false,
      },
      gqlFields: `id`,
    });

    testEntityIds.otherSourceFieldMetadataId = otherFieldMetadataId;
  });

  afterAll(async () => {
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: testEntityIds.objectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: testEntityIds.objectMetadataId },
    });
  });

  it('should hard delete a page layout filter', async () => {
    const { data: createData } = await createOnePageLayoutFilter({
      expectToFail: false,
      input: {
        label: 'Filter To Destroy',
        pageLayoutId: testEntityIds.pageLayoutId,
        fieldMetadataId: testEntityIds.sourceFieldMetadataId,
      },
    });

    const filterId = createData.createPageLayoutFilter.id;

    const { data: destroyData } = await destroyOnePageLayoutFilter({
      expectToFail: false,
      input: { id: filterId },
    });

    expect(destroyData.destroyPageLayoutFilter).toBe(true);

    const { errors } = await findOnePageLayoutFilter({
      expectToFail: true,
      input: { id: filterId },
    });

    expect(errors[0].extensions.code).toBe('NOT_FOUND');
  });

  it('should remove the filters of a deleted source field', async () => {
    await createOnePageLayoutFilter({
      expectToFail: false,
      input: {
        label: 'Filter On Deleted Field',
        pageLayoutId: testEntityIds.pageLayoutId,
        fieldMetadataId: testEntityIds.sourceFieldMetadataId,
      },
    });
    await createOnePageLayoutFilter({
      expectToFail: false,
      input: {
        label: 'Filter On Kept Field',
        pageLayoutId: testEntityIds.pageLayoutId,
        fieldMetadataId: testEntityIds.otherSourceFieldMetadataId,
      },
    });

    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: testEntityIds.sourceFieldMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneFieldMetadata({
      expectToFail: false,
      input: { idToDelete: testEntityIds.sourceFieldMetadataId },
    });

    const { data } = await findPageLayoutFilters({
      expectToFail: false,
      input: { pageLayoutId: testEntityIds.pageLayoutId },
    });

    expect(
      data.getPageLayoutFilters.map(
        (pageLayoutFilter) => pageLayoutFilter.label,
      ),
    ).toEqual(['Filter On Kept Field']);
  });

  it('should remove the filters of a destroyed page layout', async () => {
    const { data: createData } = await createOnePageLayoutFilter({
      expectToFail: false,
      input: {
        label: 'Filter On Destroyed Page Layout',
        pageLayoutId: testEntityIds.pageLayoutId,
        fieldMetadataId: testEntityIds.otherSourceFieldMetadataId,
      },
    });

    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: testEntityIds.pageLayoutId },
    });

    const { data } = await findPageLayoutFilters({
      expectToFail: false,
      input: { pageLayoutId: testEntityIds.pageLayoutId },
    });

    expect(data.getPageLayoutFilters).toEqual([]);

    const { errors } = await findOnePageLayoutFilter({
      expectToFail: true,
      input: { id: createData.createPageLayoutFilter.id },
    });

    expect(errors[0].extensions.code).toBe('NOT_FOUND');
  });
});
