import { VIEW_CHILD_READS } from 'test/integration/constants/view-child-reads.constant';
import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { destroyOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/destroy-one-page-layout-tab.util';
import { createOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/create-one-page-layout-widget.util';
import { destroyOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/destroy-one-page-layout-widget.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { createOneViewFieldGroup } from 'test/integration/metadata/suites/view-field-group/utils/create-one-view-field-group.util';
import { destroyOneViewFieldGroup } from 'test/integration/metadata/suites/view-field-group/utils/destroy-one-view-field-group.util';
import { updateOneViewFieldGroup } from 'test/integration/metadata/suites/view-field-group/utils/update-one-view-field-group.util';
import { createOneViewField } from 'test/integration/metadata/suites/view-field/utils/create-one-view-field.util';
import { destroyOneViewField } from 'test/integration/metadata/suites/view-field/utils/destroy-one-view-field.util';
import { updateOneViewField } from 'test/integration/metadata/suites/view-field/utils/update-one-view-field.util';
import { createOneViewFilterGroup } from 'test/integration/metadata/suites/view-filter-group/utils/create-one-view-filter-group.util';
import { destroyOneViewFilterGroup } from 'test/integration/metadata/suites/view-filter-group/utils/destroy-one-view-filter-group.util';
import { updateOneViewFilterGroup } from 'test/integration/metadata/suites/view-filter-group/utils/update-one-view-filter-group.util';
import { createOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/create-one-view-filter.util';
import { destroyOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/destroy-one-view-filter.util';
import { updateOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/update-one-view-filter.util';
import { createOneViewGroup } from 'test/integration/metadata/suites/view-group/utils/create-one-view-group.util';
import { destroyOneViewGroup } from 'test/integration/metadata/suites/view-group/utils/destroy-one-view-group.util';
import { updateOneViewGroup } from 'test/integration/metadata/suites/view-group/utils/update-one-view-group.util';
import { getViewNonCreatorCallers } from 'test/integration/metadata/suites/view-permissions/utils/get-view-non-creator-callers.util';
import { createOneViewSort } from 'test/integration/metadata/suites/view-sort/utils/create-one-view-sort.util';
import { destroyOneViewSort } from 'test/integration/metadata/suites/view-sort/utils/destroy-one-view-sort.util';
import { updateOneViewSort } from 'test/integration/metadata/suites/view-sort/utils/update-one-view-sort.util';
import { createViewWithChildren } from 'test/integration/metadata/suites/view/utils/create-view-with-children.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findOneView } from 'test/integration/metadata/suites/view/utils/find-one-view.util';
import { findViewChild } from 'test/integration/metadata/suites/view/utils/find-view-child.util';
import { updateOneView } from 'test/integration/metadata/suites/view/utils/update-one-view.util';
import { upsertViewWidget } from 'test/integration/metadata/suites/view/utils/upsert-view-widget.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { toComparableError } from 'test/integration/utils/to-comparable-error.util';
import {
  PageLayoutTabLayoutMode,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewSortDirection,
  WidgetType,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import {
  type BaseGraphQLError,
  ErrorCode,
} from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const UNLISTED_VIEW_NAME = 'Guest private opportunities mutations';

type MutationResponse = Promise<{ errors: BaseGraphQLError[] }>;

type ViewChildMutations = {
  childName: string;
  create: (args: {
    viewId: string;
    fieldMetadataIdByName: Record<string, string>;
    token: string;
  }) => MutationResponse;
  update: (args: {
    id: string;
    token: string;
    hasChanges: boolean;
  }) => MutationResponse;
  destroy: (args: { id: string; token: string }) => MutationResponse;
};

const VIEW_CHILD_MUTATIONS: ViewChildMutations[] = [
  {
    childName: 'view field',
    create: ({ viewId, fieldMetadataIdByName, token }) =>
      createOneViewField({
        input: { viewId, fieldMetadataId: fieldMetadataIdByName.amount },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    update: ({ id, token, hasChanges }) =>
      updateOneViewField({
        input: { id, update: hasChanges ? { isVisible: false } : {} },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    destroy: ({ id, token }) =>
      destroyOneViewField({
        input: { id },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
  },
  {
    childName: 'view filter',
    create: ({ viewId, fieldMetadataIdByName, token }) =>
      createOneViewFilter({
        input: {
          viewId,
          fieldMetadataId: fieldMetadataIdByName.name,
          operand: ViewFilterOperand.CONTAINS,
          value: 'other',
        },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    update: ({ id, token, hasChanges }) =>
      updateOneViewFilter({
        input: { id, update: hasChanges ? { value: 'changed' } : {} },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    destroy: ({ id, token }) =>
      destroyOneViewFilter({
        input: { id },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
  },
  {
    childName: 'view sort',
    create: ({ viewId, fieldMetadataIdByName, token }) =>
      createOneViewSort({
        input: {
          viewId,
          fieldMetadataId: fieldMetadataIdByName.amount,
          direction: ViewSortDirection.ASC,
        },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    update: ({ id, token, hasChanges }) =>
      updateOneViewSort({
        input: {
          id,
          update: hasChanges ? { direction: ViewSortDirection.DESC } : {},
        },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    destroy: ({ id, token }) =>
      destroyOneViewSort({ input: { id }, expectToFail: true, token }),
  },
  {
    childName: 'view group',
    create: ({ viewId, token }) =>
      createOneViewGroup({
        input: { viewId, fieldValue: 'OTHER', isVisible: true, position: 99 },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    update: ({ id, token, hasChanges }) =>
      updateOneViewGroup({
        input: { id, update: hasChanges ? { isVisible: false } : {} },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    destroy: ({ id, token }) =>
      destroyOneViewGroup({
        input: { id },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
  },
  {
    childName: 'view filter group',
    create: ({ viewId, token }) =>
      createOneViewFilterGroup({
        input: {
          viewId,
          logicalOperator: ViewFilterGroupLogicalOperator.OR,
          positionInViewFilterGroup: 1,
        },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    update: ({ id, token, hasChanges }) =>
      updateOneViewFilterGroup({
        id,
        input: hasChanges
          ? { logicalOperator: ViewFilterGroupLogicalOperator.OR }
          : {},
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    destroy: ({ id, token }) =>
      destroyOneViewFilterGroup({ id, expectToFail: true, token }),
  },
  {
    childName: 'view field group',
    create: ({ viewId, token }) =>
      createOneViewFieldGroup({
        input: { viewId, name: 'Other group', position: 2, isVisible: true },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    update: ({ id, token, hasChanges }) =>
      updateOneViewFieldGroup({
        input: { id, update: hasChanges ? { name: 'Renamed group' } : {} },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
    destroy: ({ id, token }) =>
      destroyOneViewFieldGroup({
        input: { id },
        gqlFields: 'id',
        expectToFail: true,
        token,
      }),
  },
];

const getErrorCode = ({ errors }: { errors: BaseGraphQLError[] }) =>
  errors?.[0]?.extensions?.code;

describe('unlisted view mutation visibility (integration)', () => {
  let unlistedViewId: string;
  let childIdByChildName: Record<string, string>;
  let fieldMetadataIdByName: Record<string, string>;
  let pageLayoutId: string;
  let pageLayoutTabId: string;
  let widgetId: string;

  beforeAll(async () => {
    ({ viewId: unlistedViewId, childIdByChildName } =
      await createViewWithChildren({
        name: UNLISTED_VIEW_NAME,
        isPrivate: true,
        token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      }));

    const objectMetadataId = await findObjectMetadataIdByName('opportunity');

    const { data: pageLayoutData } = await createOnePageLayout({
      expectToFail: false,
      input: { name: 'Page layout with a private view widget' },
    });

    pageLayoutId = pageLayoutData.createPageLayout.id;

    const { data: pageLayoutTabData } = await createOnePageLayoutTab({
      expectToFail: false,
      input: { title: 'Private view widget tab', pageLayoutId },
    });

    pageLayoutTabId = pageLayoutTabData.createPageLayoutTab.id;

    const { data: widgetData } = await createOnePageLayoutWidget({
      expectToFail: false,
      input: {
        title: 'Private view widget',
        type: WidgetType.RECORD_TABLE,
        pageLayoutTabId,
        objectMetadataId,
        position: {
          layoutMode: PageLayoutTabLayoutMode.GRID,
          row: 0,
          column: 0,
          rowSpan: 1,
          columnSpan: 1,
        },
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId: unlistedViewId,
        },
      },
    });

    widgetId = widgetData.createPageLayoutWidget.id;

    fieldMetadataIdByName = Object.fromEntries(
      await Promise.all(
        ['name', 'amount'].map(async (fieldName) => [
          fieldName,
          await findFieldMetadataIdByName({ objectMetadataId, fieldName }),
        ]),
      ),
    );
  });

  afterAll(async () => {
    await destroyOnePageLayoutWidget({
      expectToFail: false,
      input: { id: widgetId },
    });
    await destroyOnePageLayoutTab({
      expectToFail: false,
      input: { id: pageLayoutTabId },
    });
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: pageLayoutId },
    });
    await destroyOneView({
      viewId: unlistedViewId,
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });
  });

  describe.each(getViewNonCreatorCallers())('for $caller', ({ token }) => {
    const updateAndDestroyView = async (viewId: string) => [
      toComparableError({
        response: await updateOneView({
          viewId,
          input: { id: viewId, name: 'Renamed' },
          gqlFields: 'id',
          expectToFail: true,
          token,
        }),
        requestedId: viewId,
      }),
      toComparableError({
        response: await destroyOneView({ viewId, expectToFail: true, token }),
        requestedId: viewId,
      }),
    ];

    it('should answer an update or destroy of the view as for an unknown view', async () => {
      const errors = await updateAndDestroyView(unlistedViewId);

      expect(errors.map(({ code }) => code)).toEqual([
        ErrorCode.NOT_FOUND,
        ErrorCode.NOT_FOUND,
      ]);
      expect(errors).toEqual(await updateAndDestroyView(v4()));
    });

    it('should answer an update of the view that changes nothing as for an unknown view', async () => {
      const updateViewWithoutChanges = async (viewId: string) =>
        toComparableError({
          response: await updateOneView({
            viewId,
            input: { id: viewId },
            gqlFields: 'id name',
            expectToFail: true,
            token,
          }),
          requestedId: viewId,
        });

      const error = await updateViewWithoutChanges(unlistedViewId);

      expect(error.code).toBe(ErrorCode.NOT_FOUND);
      expect(error).toEqual(await updateViewWithoutChanges(v4()));
    });

    it.each(VIEW_CHILD_MUTATIONS)(
      'should answer an update of a $childName of the view that changes nothing as for an unknown $childName',
      async ({ childName, update }) => {
        const updateChildWithoutChanges = async (id: string) =>
          toComparableError({
            response: await update({ id, token, hasChanges: false }),
            requestedId: id,
          });

        expect(
          await updateChildWithoutChanges(childIdByChildName[childName]),
        ).toEqual(await updateChildWithoutChanges(v4()));
      },
    );

    it.each(VIEW_CHILD_MUTATIONS)(
      'should answer a create, update or destroy of a $childName of the view as for an unknown view',
      async ({ childName, create, update, destroy }) => {
        const mutateChild = async ({
          viewId,
          childId,
        }: {
          viewId: string;
          childId: string;
        }) => [
          toComparableError({
            response: await create({ viewId, fieldMetadataIdByName, token }),
            requestedId: viewId,
          }),
          toComparableError({
            response: await update({ id: childId, token, hasChanges: true }),
            requestedId: childId,
          }),
          toComparableError({
            response: await destroy({ id: childId, token }),
            requestedId: childId,
          }),
        ];

        const errors = await mutateChild({
          viewId: unlistedViewId,
          childId: childIdByChildName[childName],
        });

        expect(errors.map(({ code }) => code)).not.toContain(
          ErrorCode.METADATA_VALIDATION_FAILED,
        );
        expect(errors).toEqual(
          await mutateChild({ viewId: v4(), childId: v4() }),
        );
      },
    );
  });

  it.each([
    { caller: 'an admin', token: APPLE_JANE_ADMIN_ACCESS_TOKEN },
    { caller: 'an API key', token: API_KEY_ACCESS_TOKEN },
  ])(
    'should not return the view of a widget upsert to $caller',
    async ({ token }) => {
      const response = await upsertViewWidget({
        input: { widgetId },
        gqlFields: 'id name',
        expectToFail: true,
        token,
      });

      expect(getErrorCode(response)).toBe(ErrorCode.NOT_FOUND);
    },
  );

  it('should leave the view and its children to the creator', async () => {
    const token = APPLE_PHIL_GUEST_ACCESS_TOKEN;
    const { data } = await findOneView({
      viewId: unlistedViewId,
      gqlFields: 'id name',
      expectToFail: false,
      token,
    });

    expect(data.getView).toEqual({
      id: unlistedViewId,
      name: UNLISTED_VIEW_NAME,
    });

    for (const { childName, oneQueryName } of VIEW_CHILD_READS) {
      const childId = childIdByChildName[childName];

      expect(await findViewChild({ oneQueryName, childId, token })).toEqual({
        child: { id: childId },
        errorCode: undefined,
      });
    }
  });
});
