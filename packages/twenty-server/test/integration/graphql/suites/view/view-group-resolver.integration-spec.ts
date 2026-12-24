import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { createTestViewWithGraphQL } from 'test/integration/graphql/utils/view-graphql.util';
import { createOneSelectFieldMetadataForIntegrationTests } from 'test/integration/metadata/suites/field-metadata/utils/create-one-select-field-metadata-for-integration-tests.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { createOneViewGroup } from 'test/integration/metadata/suites/view-group/utils/create-one-view-group.util';
import { deleteOneViewGroup } from 'test/integration/metadata/suites/view-group/utils/delete-one-view-group.util';
import { destroyOneViewGroup } from 'test/integration/metadata/suites/view-group/utils/destroy-one-view-group.util';
import { findViewGroups } from 'test/integration/metadata/suites/view-group/utils/find-view-groups.util';
import { updateOneViewGroup } from 'test/integration/metadata/suites/view-group/utils/update-one-view-group.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { assertViewGroupStructure } from 'test/integration/utils/view-test.util';
import { isDefined } from 'twenty-shared/utils';

const TEST_NOT_EXISTING_VIEW_GROUP_ID = '20202020-0000-4000-8000-000000000003';

describe('View Group Resolver', () => {
  let testViewId: string;
  let testObjectMetadataId: string;
  let testFieldMetadataId: string;

  beforeAll(async () => {
    const {
      data: {
        createOneObject: { id: objectMetadataId },
      },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: 'myGroupTestObject',
        namePlural: 'myGroupTestObjects',
        labelSingular: 'My Group Test Object',
        labelPlural: 'My Group Test Objects',
        icon: 'Icon123',
      },
    });

    testObjectMetadataId = objectMetadataId;

    const { selectFieldMetadataId } =
      await createOneSelectFieldMetadataForIntegrationTests({
        input: {
          objectMetadataId: testObjectMetadataId,
        },
      });

    testFieldMetadataId = selectFieldMetadataId;
  });

  afterAll(async () => {
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: testObjectMetadataId,
        updatePayload: {
          isActive: false,
        },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: testObjectMetadataId },
    });
  });

  beforeEach(async () => {
    const view = await createTestViewWithGraphQL({
      name: 'Test View for Groups',
      objectMetadataId: testObjectMetadataId,
      mainGroupByFieldMetadataId: testFieldMetadataId,
    });

    testViewId = view.id;
  });

  afterEach(async () => {
    await destroyOneView({
      viewId: testViewId,
      expectToFail: false,
    });
  });

  describe('createViewGroup', () => {
    it('should create a new view group', async () => {
      const { data } = await createOneViewGroup({
        expectToFail: false,
        input: {
          viewId: testViewId,
          isVisible: false,
          fieldValue: 'inactive',
          position: 1,
        },
      });

      assertViewGroupStructure(data.createViewGroup, {
        isVisible: false,
        fieldValue: 'inactive',
        position: 1,
        viewId: testViewId,
      });
    });

    it('should create a view group with an empty fieldValue', async () => {
      const { data: generatedData } = await findViewGroups({
        viewId: testViewId,
        gqlFields: 'id fieldValue',
        expectToFail: false,
      });
      const generatedEmptyViewGroup = generatedData.getViewGroups.find(
        ({ fieldValue }) => fieldValue === '',
      );

      if (!isDefined(generatedEmptyViewGroup)) {
        throw new Error('Grouping should have generated a group for no value');
      }

      await deleteOneViewGroup({
        expectToFail: false,
        input: { id: generatedEmptyViewGroup.id },
      });

      const { data } = await createOneViewGroup({
        expectToFail: false,
        input: {
          viewId: testViewId,
          isVisible: true,
          fieldValue: '',
          position: 2,
        },
      });

      assertViewGroupStructure(data.createViewGroup, {
        isVisible: true,
        fieldValue: '',
        position: 2,
      });
    });

    it('should refuse a second view group for the same field value', async () => {
      const input = {
        viewId: testViewId,
        isVisible: true,
        fieldValue: 'duplicated',
        position: 3,
      };

      await createOneViewGroup({ expectToFail: false, input });

      const { errors } = await createOneViewGroup({
        expectToFail: true,
        input,
      });

      expect(JSON.stringify(errors)).toContain(
        'This view already has a group for this value',
      );

      const { data } = await findViewGroups({
        viewId: testViewId,
        gqlFields: 'id fieldValue',
        expectToFail: false,
      });

      expect(
        data.getViewGroups.filter(
          ({ fieldValue }) => fieldValue === 'duplicated',
        ),
      ).toHaveLength(1);
    });
  });

  describe('updateViewGroup', () => {
    it('should update an existing view group', async () => {
      const { data: createData } = await createOneViewGroup({
        expectToFail: false,
        input: {
          viewId: testViewId,
          isVisible: true,
          fieldValue: 'original',
          position: 0,
        },
      });
      const viewGroup = createData.createViewGroup;

      const { data } = await updateOneViewGroup({
        expectToFail: false,
        input: {
          id: viewGroup.id,
          update: {
            isVisible: false,
            fieldValue: 'updated',
            position: 5,
          },
        },
      });

      expect(data.updateViewGroup).toMatchObject({
        id: viewGroup.id,
        isVisible: false,
        fieldValue: 'updated',
        position: 5,
      });
    });

    it('should refuse a field value another group of the view has', async () => {
      const { data: firstData } = await createOneViewGroup({
        expectToFail: false,
        input: { viewId: testViewId, fieldValue: 'first' },
      });

      await createOneViewGroup({
        expectToFail: false,
        input: { viewId: testViewId, fieldValue: 'second' },
      });

      const { errors } = await updateOneViewGroup({
        expectToFail: true,
        input: {
          id: firstData.createViewGroup.id,
          update: { fieldValue: 'second' },
        },
      });

      expect(JSON.stringify(errors)).toContain(
        'This view already has a group for this value',
      );
    });

    it('should throw an error when updating non-existent view group', async () => {
      const { errors } = await updateOneViewGroup({
        expectToFail: true,
        input: {
          id: TEST_NOT_EXISTING_VIEW_GROUP_ID,
          update: {
            isVisible: false,
          },
        },
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
    });
  });

  describe('deleteViewGroup', () => {
    it('should delete an existing view group', async () => {
      const { data: createData } = await createOneViewGroup({
        expectToFail: false,
        input: {
          viewId: testViewId,
          isVisible: true,
          fieldValue: 'to delete',
          position: 0,
        },
      });
      const viewGroup = createData.createViewGroup;

      const { data } = await deleteOneViewGroup({
        expectToFail: false,
        input: {
          id: viewGroup.id,
        },
      });

      expect(data.deleteViewGroup).toMatchObject({
        id: viewGroup.id,
      });

      const { data: findData } = await findViewGroups({
        viewId: testViewId,
        expectToFail: false,
      });

      expect(
        findData.getViewGroups.map((existingViewGroup) => existingViewGroup.id),
      ).not.toContain(viewGroup.id);
    });

    it('should throw an error when deleting non-existent view group', async () => {
      const { errors } = await deleteOneViewGroup({
        expectToFail: true,
        input: {
          id: TEST_NOT_EXISTING_VIEW_GROUP_ID,
        },
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
    });
  });

  describe('destroyViewGroup', () => {
    it('should destroy an existing view group', async () => {
      const { data: createData } = await createOneViewGroup({
        expectToFail: false,
        input: {
          viewId: testViewId,
          isVisible: true,
          fieldValue: 'to destroy',
          position: 0,
        },
      });
      const viewGroup = createData.createViewGroup;

      const { data } = await destroyOneViewGroup({
        expectToFail: false,
        input: {
          id: viewGroup.id,
        },
      });

      expect(data.destroyViewGroup).toMatchObject({
        id: viewGroup.id,
      });
    });

    it('should throw an error when destroying non-existent view group', async () => {
      const { errors } = await destroyOneViewGroup({
        expectToFail: true,
        input: {
          id: TEST_NOT_EXISTING_VIEW_GROUP_ID,
        },
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
    });
  });
});
