import { randomUUID } from 'node:crypto';

import { createOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/create-one-view-filter.util';
import { updateOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/update-one-view-filter.util';
import { createViewWithChildren } from 'test/integration/metadata/suites/view/utils/create-view-with-children.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

const GROUP_ON_ANOTHER_VIEW_ERRORS = [
  {
    extensions: {
      code: 'METADATA_VALIDATION_FAILED',
      errors: {
        viewFilter: [
          {
            errors: [
              {
                code: 'INVALID_VIEW_FILTER_DATA',
                message: 'View filter group must belong to the same view',
              },
            ],
          },
        ],
      },
    },
  },
];

describe('View filter with a group on another view should fail', () => {
  let viewId: string;
  let viewFilterId: string;
  let otherViewId: string;
  let otherViewFilterGroupId: string;
  let nameFieldMetadataId: string;

  beforeAll(async () => {
    const view = await createViewWithChildren({
      name: `Filter group ${randomUUID().slice(0, 8)}`,
      isPrivate: false,
    });

    viewId = view.viewId;
    viewFilterId = view.childIdByChildName['view filter'];

    const otherView = await createViewWithChildren({
      name: `Filter group other ${randomUUID().slice(0, 8)}`,
      isPrivate: false,
    });

    otherViewId = otherView.viewId;
    otherViewFilterGroupId = otherView.childIdByChildName['view filter group'];

    nameFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: await findObjectMetadataIdByName('opportunity'),
      fieldName: 'name',
    });
  });

  afterAll(async () => {
    for (const viewIdToDestroy of [viewId, otherViewId].filter(isDefined)) {
      await destroyOneView({ viewId: viewIdToDestroy, expectToFail: false });
    }
  });

  it('when creating a filter in a group on another view', async () => {
    const { errors } = await createOneViewFilter({
      expectToFail: true,
      input: {
        viewId,
        viewFilterGroupId: otherViewFilterGroupId,
        fieldMetadataId: nameFieldMetadataId,
        operand: ViewFilterOperand.CONTAINS,
        value: 'cross view',
      },
    });

    expect(errors).toMatchObject(GROUP_ON_ANOTHER_VIEW_ERRORS);
  });

  it('when moving a filter to a group on another view', async () => {
    const { errors } = await updateOneViewFilter({
      expectToFail: true,
      input: {
        id: viewFilterId,
        update: {
          viewFilterGroupId: otherViewFilterGroupId,
        },
      },
    });

    expect(errors).toMatchObject(GROUP_ON_ANOTHER_VIEW_ERRORS);
  });
});
