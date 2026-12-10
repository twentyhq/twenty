import { randomUUID } from 'node:crypto';

import { createOneViewFilterGroup } from 'test/integration/metadata/suites/view-filter-group/utils/create-one-view-filter-group.util';
import { updateOneViewFilterGroup } from 'test/integration/metadata/suites/view-filter-group/utils/update-one-view-filter-group.util';
import { createViewWithChildren } from 'test/integration/metadata/suites/view/utils/create-view-with-children.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { ViewFilterGroupLogicalOperator } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

const PARENT_ON_ANOTHER_VIEW_ERRORS = [
  {
    extensions: {
      code: 'METADATA_VALIDATION_FAILED',
      errors: {
        viewFilterGroup: [
          {
            errors: [
              {
                code: 'INVALID_VIEW_FILTER_GROUP_DATA',
                message:
                  'Parent view filter group must belong to the same view',
              },
            ],
          },
        ],
      },
    },
  },
];

describe('View filter group with a parent on another view should fail', () => {
  let viewId: string;
  let viewFilterGroupId: string;
  let otherViewId: string;
  let otherViewFilterGroupId: string;

  beforeAll(async () => {
    const view = await createViewWithChildren({
      name: `Filter group parent ${randomUUID().slice(0, 8)}`,
      isPrivate: false,
    });

    viewId = view.viewId;
    viewFilterGroupId = view.childIdByChildName['view filter group'];

    const otherView = await createViewWithChildren({
      name: `Filter group parent other ${randomUUID().slice(0, 8)}`,
      isPrivate: false,
    });

    otherViewId = otherView.viewId;
    otherViewFilterGroupId = otherView.childIdByChildName['view filter group'];
  });

  afterAll(async () => {
    for (const viewIdToDestroy of [viewId, otherViewId].filter(isDefined)) {
      await destroyOneView({ viewId: viewIdToDestroy, expectToFail: false });
    }
  });

  it('when creating a group whose parent is on another view', async () => {
    const { errors } = await createOneViewFilterGroup({
      expectToFail: true,
      input: {
        viewId,
        logicalOperator: ViewFilterGroupLogicalOperator.AND,
        parentViewFilterGroupId: otherViewFilterGroupId,
      },
    });

    expect(errors).toMatchObject(PARENT_ON_ANOTHER_VIEW_ERRORS);
  });

  it('when updating a group to a parent on another view', async () => {
    const { errors } = await updateOneViewFilterGroup({
      id: viewFilterGroupId,
      expectToFail: true,
      input: {
        parentViewFilterGroupId: otherViewFilterGroupId,
      },
    });

    expect(errors).toMatchObject(PARENT_ON_ANOTHER_VIEW_ERRORS);
  });
});
