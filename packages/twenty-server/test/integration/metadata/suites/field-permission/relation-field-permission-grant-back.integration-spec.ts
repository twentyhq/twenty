import { upsertFieldPermissions } from 'test/integration/metadata/suites/field-permission/utils/upsert-field-permissions.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { createRelationBetweenObjects } from 'test/integration/metadata/suites/object-metadata/utils/create-relation-between-objects.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findRoles } from 'test/integration/metadata/suites/role/utils/find-roles.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';

const ROLE_GQL_FIELDS_WITH_FIELD_PERMISSIONS = `
  id
  label
  fieldPermissions {
    objectMetadataId
    fieldMetadataId
    canReadFieldValue
    canUpdateFieldValue
  }
`;

type FieldReference = { objectMetadataId: string; fieldMetadataId: string };

describe('Relation field permission grant-back', () => {
  let createdRoleId: string;
  let sourceObjectMetadataId: string;
  let targetObjectMetadataId: string;
  let relationFieldMetadataId: string;
  let inverseRelationFieldMetadataId: string;
  let morphRelationHead: FieldReference;
  let morphRelationRocketTarget: FieldReference;
  let rocketInverse: FieldReference;
  let surveyResultInverse: FieldReference;

  const findSeededField = async ({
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

    const role = data?.getRoles?.find((r) => r.id === createdRoleId);

    jestExpectToBeDefined(role);

    return role.fieldPermissions ?? [];
  };

  const restrictFieldUpdate = (field: FieldReference) =>
    upsertFieldPermissions({
      expectToFail: false,
      input: {
        roleId: createdRoleId,
        fieldPermissions: [{ ...field, canUpdateFieldValue: false }],
      },
    });

  const grantBackField = (field: FieldReference) =>
    upsertFieldPermissions({
      expectToFail: false,
      input: {
        roleId: createdRoleId,
        fieldPermissions: [
          { ...field, canReadFieldValue: null, canUpdateFieldValue: null },
        ],
      },
    });

  beforeAll(async () => {
    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Test Role For Relation Field Permission Grant Back',
        description: 'Role for relation field permission mirror tests',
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

    const {
      data: { createOneObject: sourceObject },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: 'fpGrantBackSource',
        namePlural: 'fpGrantBackSources',
        labelSingular: 'Fp Grant Back Source',
        labelPlural: 'Fp Grant Back Sources',
        icon: 'IconSettings',
      },
    });

    sourceObjectMetadataId = sourceObject.id;
    jestExpectToBeDefined(sourceObjectMetadataId);

    const {
      data: { createOneObject: targetObject },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: 'fpGrantBackTarget',
        namePlural: 'fpGrantBackTargets',
        labelSingular: 'Fp Grant Back Target',
        labelPlural: 'Fp Grant Back Targets',
        icon: 'IconSettings',
      },
    });

    targetObjectMetadataId = targetObject.id;
    jestExpectToBeDefined(targetObjectMetadataId);

    const relationField = await createRelationBetweenObjects({
      objectMetadataId: sourceObjectMetadataId,
      targetObjectMetadataId,
      type: FieldMetadataType.RELATION,
      relationType: RelationType.MANY_TO_ONE,
      name: 'grantBackTarget',
      label: 'Grant Back Target',
      targetFieldLabel: 'Grant Back Sources',
    });

    relationFieldMetadataId = relationField.id;
    inverseRelationFieldMetadataId =
      relationField.relation.targetFieldMetadata.id;
    jestExpectToBeDefined(relationFieldMetadataId);
    jestExpectToBeDefined(inverseRelationFieldMetadataId);

    [
      morphRelationHead,
      morphRelationRocketTarget,
      rocketInverse,
      surveyResultInverse,
    ] = await Promise.all([
      findSeededField({
        objectNameSingular: 'pet',
        fieldName: 'polymorphicOwner',
      }),
      findSeededField({
        objectNameSingular: 'pet',
        fieldName: 'polymorphicOwnerRocket',
      }),
      findSeededField({ objectNameSingular: 'rocket', fieldName: 'ownedPets' }),
      findSeededField({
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

    for (const objectMetadataId of [
      sourceObjectMetadataId,
      targetObjectMetadataId,
    ]) {
      if (!isDefined(objectMetadataId)) {
        continue;
      }

      await updateOneObjectMetadata({
        expectToFail: false,
        input: {
          idToUpdate: objectMetadataId,
          updatePayload: { isActive: false },
        },
      });
      await deleteOneObjectMetadata({
        expectToFail: false,
        input: { idToDelete: objectMetadataId },
      });
    }
  });

  describe.each([
    {
      side: 'many-to-one',
      restricted: () => ({
        objectMetadataId: sourceObjectMetadataId,
        fieldMetadataId: relationFieldMetadataId,
      }),
      mirrored: () => [
        {
          objectMetadataId: targetObjectMetadataId,
          fieldMetadataId: inverseRelationFieldMetadataId,
        },
      ],
    },
    {
      side: 'one-to-many',
      restricted: () => ({
        objectMetadataId: targetObjectMetadataId,
        fieldMetadataId: inverseRelationFieldMetadataId,
      }),
      mirrored: () => [
        {
          objectMetadataId: sourceObjectMetadataId,
          fieldMetadataId: relationFieldMetadataId,
        },
      ],
    },
    {
      side: 'morph head',
      restricted: () => morphRelationHead,
      mirrored: () => [rocketInverse, surveyResultInverse],
    },
    {
      side: 'morph target',
      restricted: () => morphRelationRocketTarget,
      mirrored: () => [rocketInverse],
    },
  ])('restricting the $side side', ({ restricted, mirrored }) => {
    afterEach(async () => {
      await grantBackField(restricted());
    });

    it('should mirror the edit restriction onto the inverse relation fields', async () => {
      await restrictFieldUpdate(restricted());

      const fieldPermissions = await findFieldPermissionsForRole();

      expect(fieldPermissions).toHaveLength(mirrored().length + 1);
      expect(fieldPermissions).toEqual(
        expect.arrayContaining(
          [restricted(), ...mirrored()].map((field) =>
            expect.objectContaining({
              ...field,
              canReadFieldValue: null,
              canUpdateFieldValue: false,
            }),
          ),
        ),
      );
    });

    it('should delete every row when the restricted field is granted back', async () => {
      await restrictFieldUpdate(restricted());

      expect(await findFieldPermissionsForRole()).toHaveLength(
        mirrored().length + 1,
      );

      await grantBackField(restricted());

      expect(await findFieldPermissionsForRole()).toHaveLength(0);
    });

    it('should not create empty rows when granting back a field that has no permissions', async () => {
      expect(await findFieldPermissionsForRole()).toHaveLength(0);

      await grantBackField(restricted());

      expect(await findFieldPermissionsForRole()).toHaveLength(0);
    });
  });
});
