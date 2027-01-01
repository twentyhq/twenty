import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatFieldPermissionMaps } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission-maps.type';
import { type FlatFieldPermission } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission.type';
import { fromCreateFieldPermissionInputToUniversalFlatFieldPermission } from 'src/engine/metadata-modules/flat-field-permission/utils/from-create-field-permission-input-to-universal-flat-field-permission.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import {
  type FieldPermissionInput,
  type UpsertFieldPermissionsInput,
} from 'src/engine/metadata-modules/object-permission/dtos/upsert-field-permissions.input';
import { filterFieldPermissionsOfInput } from 'src/engine/metadata-modules/object-permission/utils/filter-field-permissions-of-input.util';
import { isFieldRestrictableOnRowLevelPermissionRule } from 'src/engine/metadata-modules/object-permission/utils/is-field-restrictable-on-row-level-permission-rule.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { type FlatRowLevelPermissionPredicateGroupMaps } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate-group-maps.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { type UniversalFlatFieldPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-permission.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

type DesiredFieldPermission = {
  fieldPermissionInput: FieldPermissionInput;
  isMirrored: boolean;
};

const keyFrom = ({
  objectMetadataId,
  fieldMetadataId,
  rowLevelPermissionPredicateGroupId,
}: Pick<
  FieldPermissionInput,
  'objectMetadataId' | 'fieldMetadataId' | 'rowLevelPermissionPredicateGroupId'
>) =>
  `${objectMetadataId}:${fieldMetadataId}:${rowLevelPermissionPredicateGroupId ?? ''}`;

const isCleared = ({
  canReadFieldValue,
  canUpdateFieldValue,
}: Pick<
  FieldPermissionInput,
  'canReadFieldValue' | 'canUpdateFieldValue'
>): boolean => !isDefined(canReadFieldValue) && !isDefined(canUpdateFieldValue);

// Leaving out both values clears the restriction, leaving out one of them keeps it as it is
const normalizeClearedValues = (
  fieldPermissionInput: FieldPermissionInput,
): FieldPermissionInput =>
  isCleared(fieldPermissionInput)
    ? {
        ...fieldPermissionInput,
        canReadFieldValue: null,
        canUpdateFieldValue: null,
      }
    : fieldPermissionInput;

@Injectable()
export class FieldPermissionService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
  ) {}

  public async upsertFieldPermissions({
    workspaceId,
    input,
  }: {
    workspaceId: string;
    input: UpsertFieldPermissionsInput;
  }): Promise<FlatFieldPermission[]> {
    const [
      {
        flatRoleMaps,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatRowLevelPermissionPredicateGroupMaps,
      },
      { flatFieldPermissionMaps, rolesPermissions },
    ] = await Promise.all([
      this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatRoleMaps',
            'flatObjectMetadataMaps',
            'flatFieldMetadataMaps',
            'flatRowLevelPermissionPredicateGroupMaps',
          ],
        },
      ),
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldPermissionMaps',
        'rolesPermissions',
      ]),
    ]);

    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: input.roleId,
      flatEntityMaps: flatRoleMaps,
    });
    const currentFieldPermissions = this.findFieldPermissionsOfRole({
      flatFieldPermissionMaps,
      roleId: input.roleId,
    });

    for (const fieldPermission of input.fieldPermissions) {
      this.validateFieldPermission({
        allFieldPermissions: input.fieldPermissions,
        fieldPermission,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatRowLevelPermissionPredicateGroupMaps,
        rolesPermissions,
        flatRole,
      });
    }

    const desiredFieldPermissions = [
      ...input.fieldPermissions.map((fieldPermissionInput) => ({
        fieldPermissionInput: normalizeClearedValues(fieldPermissionInput),
        isMirrored: false,
      })),
      ...this.buildMirroredFieldPermissions({
        inputFieldPermissions: input.fieldPermissions,
        flatFieldMetadataMaps,
      }),
    ];

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const flatEntityToCreate: (UniversalFlatFieldPermission & {
      id: string;
    })[] = [];
    const flatEntityToUpdate: UniversalFlatFieldPermission[] = [];
    const flatEntityToDelete: UniversalFlatFieldPermission[] = [];

    const desiredByKey = new Map(
      desiredFieldPermissions.map((desired) => [
        keyFrom(desired.fieldPermissionInput),
        desired,
      ]),
    );

    const currentByKey = new Map(
      currentFieldPermissions.map((fieldPermission) => [
        keyFrom(fieldPermission),
        fieldPermission,
      ]),
    );

    for (const { fieldPermissionInput, isMirrored } of desiredByKey.values()) {
      const current = currentByKey.get(keyFrom(fieldPermissionInput));

      if (!isDefined(current)) {
        if (!isCleared(fieldPermissionInput)) {
          flatEntityToCreate.push(
            fromCreateFieldPermissionInputToUniversalFlatFieldPermission({
              fieldPermissionInput,
              roleId: input.roleId,
              flatApplication: workspaceCustomFlatApplication,
              flatRoleMaps,
              flatObjectMetadataMaps,
              flatFieldMetadataMaps,
              flatRowLevelPermissionPredicateGroupMaps,
            }),
          );
        }

        continue;
      }

      const values = {
        canReadFieldValue:
          fieldPermissionInput.canReadFieldValue !== undefined
            ? fieldPermissionInput.canReadFieldValue
            : current.canReadFieldValue,
        canUpdateFieldValue:
          fieldPermissionInput.canUpdateFieldValue !== undefined
            ? fieldPermissionInput.canUpdateFieldValue
            : current.canUpdateFieldValue,
      };

      if (isCleared(values)) {
        // The mirror pass only owns rows it could have written itself; another application's row is left alone
        const isForeignMirroredRow =
          isMirrored &&
          current.applicationUniversalIdentifier !==
            workspaceCustomFlatApplication.universalIdentifier;

        if (!isForeignMirroredRow) {
          flatEntityToDelete.push(current);
        }
      } else if (
        values.canReadFieldValue !== current.canReadFieldValue ||
        values.canUpdateFieldValue !== current.canUpdateFieldValue
      ) {
        flatEntityToUpdate.push({
          ...current,
          ...values,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    if (
      flatEntityToCreate.length === 0 &&
      flatEntityToUpdate.length === 0 &&
      flatEntityToDelete.length === 0
    ) {
      return filterFieldPermissionsOfInput({
        fieldPermissions: currentFieldPermissions,
        input,
      });
    }

    const buildAndRunResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            fieldPermission: {
              flatEntityToCreate,
              flatEntityToUpdate,
              flatEntityToDelete,
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (buildAndRunResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        buildAndRunResult,
        'Validation errors occurred while upserting field permissions',
      );
    }

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'rolesPermissions',
    ]);

    const { flatFieldPermissionMaps: freshFlatFieldPermissionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldPermissionMaps',
      ]);

    return filterFieldPermissionsOfInput({
      fieldPermissions: this.findFieldPermissionsOfRole({
        flatFieldPermissionMaps: freshFlatFieldPermissionMaps,
        roleId: input.roleId,
      }),
      input,
    });
  }

  private findFieldPermissionsOfRole({
    flatFieldPermissionMaps,
    roleId,
  }: {
    flatFieldPermissionMaps: FlatFieldPermissionMaps;
    roleId: string;
  }): FlatFieldPermission[] {
    return Object.values(flatFieldPermissionMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((fieldPermission) => fieldPermission.roleId === roleId);
  }

  private validateFieldPermission({
    allFieldPermissions,
    fieldPermission,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    flatRowLevelPermissionPredicateGroupMaps,
    rolesPermissions,
    flatRole,
  }: {
    allFieldPermissions: FieldPermissionInput[];
    fieldPermission: FieldPermissionInput;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    flatRowLevelPermissionPredicateGroupMaps: FlatRowLevelPermissionPredicateGroupMaps;
    rolesPermissions: Record<string, RoleRecordsPermissions>;
    flatRole: { id: string } | undefined;
  }) {
    const duplicateFieldPermissions = allFieldPermissions.filter(
      (permission) => keyFrom(permission) === keyFrom(fieldPermission),
    );

    if (duplicateFieldPermissions.length > 1) {
      throw new UserInputError(
        `Cannot accept more than one fieldPermission for field ${fieldPermission.fieldMetadataId} in input.`,
      );
    }

    if (
      (isDefined(fieldPermission.canUpdateFieldValue) &&
        fieldPermission.canUpdateFieldValue !== false) ||
      (isDefined(fieldPermission.canReadFieldValue) &&
        fieldPermission.canReadFieldValue !== false)
    ) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ONLY_FIELD_RESTRICTION_ALLOWED,
        PermissionsExceptionCode.ONLY_FIELD_RESTRICTION_ALLOWED,
        {
          userFriendlyMessage: msg`Field permissions can only be used to restrict access, not to grant additional permissions.`,
        },
      );
    }

    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: fieldPermission.objectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.OBJECT_METADATA_NOT_FOUND,
        PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND,
        {
          userFriendlyMessage: msg`The object you are trying to set permissions for could not be found. It may have been deleted.`,
        },
      );
    }

    const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: fieldPermission.fieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (
      !isDefined(flatFieldMetadata) ||
      flatFieldMetadata.objectMetadataId !== fieldPermission.objectMetadataId
    ) {
      throw new PermissionsException(
        PermissionsExceptionMessage.FIELD_METADATA_NOT_FOUND,
        PermissionsExceptionCode.FIELD_METADATA_NOT_FOUND,
        {
          userFriendlyMessage: msg`The field you are trying to set permissions for could not be found. It may have been deleted.`,
        },
      );
    }

    if (
      isDefined(fieldPermission.rowLevelPermissionPredicateGroupId) &&
      (isDefined(fieldPermission.canReadFieldValue) ||
        isDefined(fieldPermission.canUpdateFieldValue))
    ) {
      this.validateRlsRuleFieldPermissionOrThrow({
        rowLevelPermissionPredicateGroupId:
          fieldPermission.rowLevelPermissionPredicateGroupId,
        flatFieldMetadata,
        flatRowLevelPermissionPredicateGroupMaps,
        roleId: flatRole?.id,
      });
    }

    const rolePermissionOnObject = isDefined(flatRole)
      ? rolesPermissions[flatRole.id]?.objects[fieldPermission.objectMetadataId]
      : undefined;

    if (isDefined(flatRole) && !isDefined(rolePermissionOnObject)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.OBJECT_PERMISSION_NOT_FOUND,
        PermissionsExceptionCode.OBJECT_PERMISSION_NOT_FOUND,
        {
          userFriendlyMessage: msg`No permissions are set for this role on the selected object. Please set object permissions first.`,
        },
      );
    }
  }

  private validateRlsRuleFieldPermissionOrThrow({
    rowLevelPermissionPredicateGroupId,
    flatFieldMetadata,
    flatRowLevelPermissionPredicateGroupMaps,
    roleId,
  }: {
    rowLevelPermissionPredicateGroupId: string;
    flatFieldMetadata: FlatFieldMetadata;
    flatRowLevelPermissionPredicateGroupMaps: FlatRowLevelPermissionPredicateGroupMaps;
    roleId: string | undefined;
  }) {
    const flatRowLevelPermissionPredicateGroup =
      findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: rowLevelPermissionPredicateGroupId,
        flatEntityMaps: flatRowLevelPermissionPredicateGroupMaps,
      });

    if (
      !isDefined(flatRowLevelPermissionPredicateGroup) ||
      isDefined(flatRowLevelPermissionPredicateGroup.deletedAt) ||
      isDefined(
        flatRowLevelPermissionPredicateGroup.parentRowLevelPermissionPredicateGroupId,
      ) ||
      flatRowLevelPermissionPredicateGroup.roleId !== roleId ||
      flatRowLevelPermissionPredicateGroup.objectMetadataId !==
        flatFieldMetadata.objectMetadataId
    ) {
      throw new PermissionsException(
        'Field permissions can only target a root row level permission group of the same role and object',
        PermissionsExceptionCode.INVALID_ARG,
        {
          userFriendlyMessage: msg`This row level permission rule does not belong to this role and object.`,
        },
      );
    }

    if (!isFieldRestrictableOnRowLevelPermissionRule(flatFieldMetadata)) {
      throw new PermissionsException(
        `Field ${flatFieldMetadata.name} cannot be restricted on a row level permission rule`,
        PermissionsExceptionCode.INVALID_ARG,
        {
          userFriendlyMessage: msg`Required fields and morph relations cannot be restricted on a row level permission rule.`,
        },
      );
    }
  }

  private buildMirroredFieldPermissions({
    inputFieldPermissions,
    flatFieldMetadataMaps,
  }: {
    inputFieldPermissions: FieldPermissionInput[];
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  }): DesiredFieldPermission[] {
    const inputByKey = new Map(
      inputFieldPermissions.map((inputFieldPermission) => [
        keyFrom(inputFieldPermission),
        inputFieldPermission,
      ]),
    );

    return inputFieldPermissions.flatMap((fieldPermission) => {
      // An RLS rule filters one object, so it has no meaning on the other side of a relation
      if (isDefined(fieldPermission.rowLevelPermissionPredicateGroupId)) {
        return [];
      }

      const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: fieldPermission.fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      });

      if (
        flatFieldMetadata?.type !== FieldMetadataType.RELATION ||
        !isDefined(flatFieldMetadata.relationTargetObjectMetadataId) ||
        !isDefined(flatFieldMetadata.relationTargetFieldMetadataId)
      ) {
        return [];
      }

      const mirroredFieldPermission = {
        ...normalizeClearedValues(fieldPermission),
        objectMetadataId: flatFieldMetadata.relationTargetObjectMetadataId,
        fieldMetadataId: flatFieldMetadata.relationTargetFieldMetadataId,
      };
      const targetInInput = inputByKey.get(keyFrom(mirroredFieldPermission));

      if (!isDefined(targetInInput)) {
        return [
          { fieldPermissionInput: mirroredFieldPermission, isMirrored: true },
        ];
      }

      if (
        fieldPermission.canReadFieldValue !== targetInInput.canReadFieldValue ||
        fieldPermission.canUpdateFieldValue !==
          targetInInput.canUpdateFieldValue
      ) {
        throw new UserInputError(
          'Conflicting field permissions found for relation target field',
          {
            userFriendlyMessage: msg`Contradicting field permissions have been detected on a relation field.`,
          },
        );
      }

      return [];
    });
  }
}
