import { upsertFieldPermissions } from 'test/integration/metadata/suites/field-permission/utils/upsert-field-permissions.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findRoles } from 'test/integration/metadata/suites/role/utils/find-roles.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { isDefined } from 'twenty-shared/utils';

const ROLE_GQL_FIELDS_WITH_FIELD_PERMISSIONS = `
  id
  fieldPermissions {
    objectMetadataId
    fieldMetadataId
    canReadFieldValue
    canUpdateFieldValue
  }
`;

type FieldReference = { objectMetadataId: string; fieldMetadataId: string };

describe('Morph relation field permission mirror', () => {
  let createdRoleId: string;
  let morphRelationHead: FieldReference;
  let rocketTarget: FieldReference;
  let rocketInverse: FieldReference;
  let surveyResultInverse: FieldReference;

  const findField = async ({
    objectNameSingular,
    fieldName,
  }: {
    objectNameSingular: string;
    fieldName: string;
  }): Promise<FieldReference> => {
    const objectMetadataId =
      await findObjectMetadataIdByName(objectNameSingular);

    return {
      objectMetadataId,
      fieldMetadataId: await findFieldMetadataIdByName({
        objectMetadataId,
        fieldName,
      }),
    };
  };

  const findFieldPermissionsForRole = async () => {
    const { data } = await findRoles({
      expectToFail: false,
      gqlFields: ROLE_GQL_FIELDS_WITH_FIELD_PERMISSIONS,
    });

    const role = data?.getRoles?.find(({ id }) => id === createdRoleId);

    jestExpectToBeDefined(role);

    return role.fieldPermissions ?? [];
  };

  const setFieldRead = ({
    field,
    canReadFieldValue,
  }: {
    field: FieldReference;
    canReadFieldValue: false | null;
  }) =>
    upsertFieldPermissions({
      expectToFail: false,
      input: {
        roleId: createdRoleId,
        fieldPermissions: [
          { ...field, canReadFieldValue, canUpdateFieldValue: null },
        ],
      },
    });

  const unreadable = (field: FieldReference) =>
    expect.objectContaining({ ...field, canReadFieldValue: false });

  beforeAll(async () => {
    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Test Role For Morph Relation Field Permission Mirror',
        description: 'Role for morph relation field permission mirror tests',
        icon: 'IconSettings',
        canUpdateAllSettings: false,
        canAccessAllTools: true,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: true,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
        canBeAssignedToUsers: true,
        canBeAssignedToAgents: false,
        canBeAssignedToApiKeys: false,
      },
    });

    createdRoleId = roleData?.createOneRole?.id;
    jestExpectToBeDefined(createdRoleId);

    [morphRelationHead, rocketTarget, rocketInverse, surveyResultInverse] =
      await Promise.all([
        findField({ objectNameSingular: 'pet', fieldName: 'polymorphicOwner' }),
        findField({
          objectNameSingular: 'pet',
          fieldName: 'polymorphicOwnerRocket',
        }),
        findField({ objectNameSingular: 'rocket', fieldName: 'ownedPets' }),
        findField({
          objectNameSingular: 'surveyResult',
          fieldName: 'ownedPets',
        }),
      ]);
  });

  afterAll(async () => {
    if (isDefined(createdRoleId)) {
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: createdRoleId },
      });
    }
  });

  describe.each([
    {
      restrictedField: 'head',
      restricted: () => morphRelationHead,
      mirrored: () => [rocketInverse, surveyResultInverse],
    },
    {
      restrictedField: 'target',
      restricted: () => rocketTarget,
      mirrored: () => [rocketInverse],
    },
  ])(
    'restricting the morph relation $restrictedField',
    ({ restricted, mirrored }) => {
      afterEach(async () => {
        await setFieldRead({ field: restricted(), canReadFieldValue: null });
      });

      it('should make the inverse relation fields unreadable too', async () => {
        await setFieldRead({ field: restricted(), canReadFieldValue: false });

        const fieldPermissions = await findFieldPermissionsForRole();

        expect(fieldPermissions).toHaveLength(mirrored().length + 1);
        expect(fieldPermissions).toEqual(
          expect.arrayContaining([restricted(), ...mirrored()].map(unreadable)),
        );
      });

      it('should delete every row when the restricted field is granted back', async () => {
        await setFieldRead({ field: restricted(), canReadFieldValue: false });
        await setFieldRead({ field: restricted(), canReadFieldValue: null });

        expect(await findFieldPermissionsForRole()).toHaveLength(0);
      });
    },
  );
});
