import { randomUUID } from 'node:crypto';

import { createOneViewField } from 'test/integration/metadata/suites/view-field/utils/create-one-view-field.util';
import { findViewFields } from 'test/integration/metadata/suites/view-field/utils/find-view-fields.util';
import { updateOneViewField } from 'test/integration/metadata/suites/view-field/utils/update-one-view-field.util';
import { createViewWithChildren } from 'test/integration/metadata/suites/view/utils/create-view-with-children.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findViews } from 'test/integration/metadata/suites/view/utils/find-views.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { ViewKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

const GROUP_ON_ANOTHER_VIEW_ERRORS = [
  {
    extensions: {
      code: 'METADATA_VALIDATION_FAILED',
      errors: {
        viewField: [
          {
            errors: [
              {
                code: 'INVALID_VIEW_DATA',
                message: 'View field group must belong to the same view',
              },
            ],
          },
        ],
      },
    },
  },
];

describe('View field with a group on another view should fail', () => {
  let viewId: string;
  let viewFieldId: string;
  let otherViewId: string;
  let otherViewFieldGroupId: string;
  let opportunityObjectMetadataId: string;
  let amountFieldMetadataId: string;

  beforeAll(async () => {
    const view = await createViewWithChildren({
      name: `Field group ${randomUUID().slice(0, 8)}`,
      isPrivate: false,
    });

    viewId = view.viewId;
    viewFieldId = view.childIdByChildName['view field'];

    const otherView = await createViewWithChildren({
      name: `Field group other ${randomUUID().slice(0, 8)}`,
      isPrivate: false,
    });

    otherViewId = otherView.viewId;
    otherViewFieldGroupId = otherView.childIdByChildName['view field group'];

    opportunityObjectMetadataId =
      await findObjectMetadataIdByName('opportunity');

    amountFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: opportunityObjectMetadataId,
      fieldName: 'amount',
    });
  });

  afterAll(async () => {
    for (const viewIdToDestroy of [viewId, otherViewId].filter(isDefined)) {
      await destroyOneView({ viewId: viewIdToDestroy, expectToFail: false });
    }
  });

  it('when creating a view field in a group on another view', async () => {
    const { errors } = await createOneViewField({
      expectToFail: true,
      input: {
        viewId,
        fieldMetadataId: amountFieldMetadataId,
        viewFieldGroupId: otherViewFieldGroupId,
        position: 2,
        isVisible: true,
        size: 150,
      },
    });

    expect(errors).toMatchObject(GROUP_ON_ANOTHER_VIEW_ERRORS);
  });

  it('when moving a view field to a group on another view', async () => {
    const { errors } = await updateOneViewField({
      expectToFail: true,
      input: {
        id: viewFieldId,
        update: {
          viewFieldGroupId: otherViewFieldGroupId,
        },
      },
    });

    expect(errors).toMatchObject(GROUP_ON_ANOTHER_VIEW_ERRORS);
  });

  it('when moving a standard view field to a group on another view through an override', async () => {
    const {
      data: { getViews },
    } = await findViews({
      objectMetadataId: opportunityObjectMetadataId,
      gqlFields: `
        id
        key
      `,
      expectToFail: false,
    });

    const indexView = getViews.find((view) => view.key === ViewKey.INDEX);

    jestExpectToBeDefined(indexView);

    const {
      data: {
        getViewFields: [standardViewField],
      },
    } = await findViewFields({
      viewId: indexView.id,
      gqlFields: 'id',
      expectToFail: false,
    });

    jestExpectToBeDefined(standardViewField);

    const { errors } = await updateOneViewField({
      expectToFail: true,
      input: {
        id: standardViewField.id,
        update: {
          viewFieldGroupId: otherViewFieldGroupId,
        },
      },
    });

    expect(errors).toMatchObject(GROUP_ON_ANOTHER_VIEW_ERRORS);
  });
});
