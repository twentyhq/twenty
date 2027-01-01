import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { type RoleManifest } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ApiKeyRoleService } from 'src/engine/core-modules/api-key/services/api-key-role.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { fromCreateRoleInputToFlatRoleToCreate } from 'src/engine/metadata-modules/flat-role/utils/from-create-role-input-to-flat-role-to-create.util';
import { fromDeleteRoleInputToFlatRoleOrThrow } from 'src/engine/metadata-modules/flat-role/utils/from-delete-role-input-to-flat-role-or-throw.util';
import { fromUpdateRoleInputToFlatRoleToUpdateOrThrow } from 'src/engine/metadata-modules/flat-role/utils/from-update-role-input-to-flat-role-to-update-or-throw.util';
import { ROLE_TARGET_FOREIGN_KEY_PROPERTIES } from 'src/engine/metadata-modules/flat-role-target/constants/role-target-foreign-key-properties.constant';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { fromFlatFieldPermissionToFieldPermissionDto } from 'src/engine/metadata-modules/object-permission/utils/from-flat-field-permission-to-field-permission-dto.util';
import { fromFlatObjectPermissionToObjectPermissionDto } from 'src/engine/metadata-modules/object-permission/utils/from-flat-object-permission-to-object-permission-dto.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { ROLE_DOCUMENT_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS } from 'src/engine/metadata-modules/role/constants/role-document-dependency-flat-entity-maps-keys.constant';
import { type CreateRoleInput } from 'src/engine/metadata-modules/role/dtos/create-role.input';
import { RoleDTO } from 'src/engine/metadata-modules/role/dtos/role.dto';
import { type UpdateRoleInput } from 'src/engine/metadata-modules/role/dtos/update-role.input';
import { buildRoleDocumentFromToFlatEntityMaps } from 'src/engine/metadata-modules/role/utils/build-role-document-from-to-flat-entity-maps.util';
import { fromFlatRoleToRoleManifest } from 'src/engine/metadata-modules/role/utils/from-flat-role-to-role-manifest.util';
import { fromFlatRoleToRoleDto } from 'src/engine/metadata-modules/role/utils/fromFlatRoleToRoleDto.util';
import { getRolePermissionFlagDtos } from 'src/engine/metadata-modules/role/utils/get-role-permission-flag-dtos.util';
import { validateRoleDocumentDoesNotLockOutActorOrThrow } from 'src/engine/metadata-modules/role/utils/validate-role-document-does-not-lock-out-actor-or-throw.util';
import { validateRoleDocumentOrThrow } from 'src/engine/metadata-modules/role/utils/validate-role-document-or-throw.util';
import {
  validateRoleDeletionDoesNotLockOutActorOrThrow,
  validateRoleUpdateDoesNotLockOutActorOrThrow,
} from 'src/engine/metadata-modules/role/utils/validate-role-mutation-does-not-lock-out-actor.util';
import {
  RowLevelPermissionPredicateException,
  RowLevelPermissionPredicateExceptionCode,
} from 'src/engine/metadata-modules/row-level-permission-predicate/exceptions/row-level-permission-predicate.exception';
import { RowLevelPermissionPredicateService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-predicate.service';
import { fromCreateRoleTargetInputToFlatRoleTargetToCreate } from 'src/engine/metadata-modules/role-target/utils/from-create-role-target-input-to-flat-role-target-to-create.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class RoleService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly applicationService: ApplicationService,
    private readonly apiKeyRoleService: ApiKeyRoleService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly rowLevelPermissionPredicateService: RowLevelPermissionPredicateService,
  ) {}

  public async getWorkspaceRoles(workspaceId: string): Promise<RoleDTO[]> {
    const { flatRoleMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps'],
        },
      );

    return this.findManyWithRelationsFromCache(
      Object.values(flatRoleMaps.byUniversalIdentifier)
        .filter(isDefined)
        .filter((flatRole) => !flatRole.isSystemSideEffect),
      workspaceId,
    );
  }

  private async findManyWithRelationsFromCache(
    flatRoles: FlatRole[],
    workspaceId: string,
  ): Promise<RoleDTO[]> {
    const {
      flatRolePermissionFlagMaps,
      flatPermissionFlagMaps,
      flatObjectPermissionMaps,
      flatFieldPermissionMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatRolePermissionFlagMaps',
            'flatPermissionFlagMaps',
            'flatObjectPermissionMaps',
            'flatFieldPermissionMaps',
          ],
        },
      );

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    return flatRoles.map((flatRole) => {
      const roleDto = fromFlatRoleToRoleDto(flatRole);

      roleDto.isEditable =
        flatRole.isEditable &&
        flatRole.applicationId === workspaceCustomFlatApplication.id;

      roleDto.permissionFlags = getRolePermissionFlagDtos({
        flatRole,
        flatRolePermissionFlagMaps,
        flatPermissionFlagMaps,
      });

      roleDto.objectPermissions = findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: flatRole.objectPermissionIds,
        flatEntityMaps: flatObjectPermissionMaps,
      }).map(fromFlatObjectPermissionToObjectPermissionDto);

      roleDto.fieldPermissions = findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: flatRole.fieldPermissionIds,
        flatEntityMaps: flatFieldPermissionMaps,
      })
        .filter(
          ({ rowLevelPermissionPredicateGroupId }) =>
            !isDefined(rowLevelPermissionPredicateGroupId),
        )
        .map(fromFlatFieldPermissionToFieldPermissionDto);

      roleDto.rowLevelPermissionFieldPermissions =
        findManyFlatEntityByIdInFlatEntityMaps({
          flatEntityIds: flatRole.fieldPermissionIds,
          flatEntityMaps: flatFieldPermissionMaps,
        })
          .filter(({ rowLevelPermissionPredicateGroupId }) =>
            isDefined(rowLevelPermissionPredicateGroupId),
          )
          .map(fromFlatFieldPermissionToFieldPermissionDto);

      return roleDto;
    });
  }

  public async getRoleById(
    id: string,
    workspaceId: string,
  ): Promise<RoleDTO | null> {
    const { flatRoleMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps'],
        },
      );

    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(flatRole)) {
      return null;
    }

    const [roleDto] = await this.findManyWithRelationsFromCache(
      [flatRole],
      workspaceId,
    );

    return roleDto;
  }

  public async getRoleManifest({
    roleId,
    workspaceId,
  }: {
    roleId: string;
    workspaceId: string;
  }): Promise<RoleManifest> {
    const flatEntityMaps =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatRoleMaps',
            'flatObjectPermissionMaps',
            'flatFieldPermissionMaps',
            'flatRowLevelPermissionRuleMaps',
            'flatRowLevelPermissionPredicateGroupMaps',
            'flatRowLevelPermissionPredicateMaps',
            'flatRolePermissionFlagMaps',
            'flatRoleApplicationMaps',
          ],
        },
      );

    return fromFlatRoleToRoleManifest({
      flatRole: findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: roleId,
        flatEntityMaps: flatEntityMaps.flatRoleMaps,
      }),
      flatEntityMaps,
      hasRowLevelPermissionFeature:
        await this.rowLevelPermissionPredicateService.hasRowLevelPermissionFeature(
          workspaceId,
        ),
    });
  }

  public async getRoleByUniversalIdentifier({
    universalIdentifier,
    workspaceId,
  }: {
    universalIdentifier: string;
    workspaceId: string;
  }): Promise<RoleDTO | null> {
    const { flatRoleMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps'],
        },
      );

    const flatRoleEntity = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: flatRoleMaps,
      universalIdentifier,
    });

    return isDefined(flatRoleEntity)
      ? fromFlatRoleToRoleDto(flatRoleEntity)
      : null;
  }

  public async createRole({
    input,
    workspaceId,
    ownerFlatApplication,
  }: {
    input: CreateRoleInput;
    workspaceId: string;
    ownerFlatApplication: FlatApplication;
  }): Promise<RoleDTO> {
    const flatRoleToCreate = fromCreateRoleInputToFlatRoleToCreate({
      createRoleInput: input,
      workspaceId,
      flatApplication: ownerFlatApplication,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            role: {
              flatEntityToCreate: [flatRoleToCreate],
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            ownerFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while creating role',
      );
    }

    const { flatRoleMaps: recomputedFlatRoleMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps'],
        },
      );

    return fromFlatRoleToRoleDto(
      findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: flatRoleToCreate.id,
        flatEntityMaps: recomputedFlatRoleMaps,
      }),
    );
  }

  public async findRoleUniversalIdentifier({
    workspaceId,
    roleId,
  }: {
    workspaceId: string;
    roleId: string;
  }): Promise<string | undefined> {
    const { flatRoleMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatRoleMaps'] },
      );

    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: roleId,
      flatEntityMaps: flatRoleMaps,
    });

    return flatRole?.universalIdentifier;
  }

  public async updateRole({
    input,
    workspaceId,
    ownerFlatApplication,
    actingRoleIds,
    authContext,
  }: {
    input: UpdateRoleInput;
    workspaceId: string;
    ownerFlatApplication?: FlatApplication;
    actingRoleIds?: string[];
    authContext?: WorkspaceAuthContext;
  }): Promise<RoleDTO> {
    const resolvedOwnerFlatApplication =
      ownerFlatApplication ??
      (
        await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
          { workspaceId },
        )
      ).workspaceCustomFlatApplication;

    const { flatRoleMaps: existingFlatRoleMaps, flatRolePermissionFlagMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps', 'flatRolePermissionFlagMaps'],
        },
      );

    const flatRoleToUpdate = fromUpdateRoleInputToFlatRoleToUpdateOrThrow({
      flatRoleMaps: existingFlatRoleMaps,
      updateRoleInput: input,
    });

    const existingFlatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: input.id,
      flatEntityMaps: existingFlatRoleMaps,
    });

    if (isDefined(existingFlatRole)) {
      validateRoleUpdateDoesNotLockOutActorOrThrow({
        flatRole: existingFlatRole,
        canUpdateAllSettingsUpdate: input.update.canUpdateAllSettings,
        actingRoleIds,
        flatRolePermissionFlagMaps,
      });
    }

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            role: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [flatRoleToUpdate],
            },
          },
          workspaceId,
          authContext,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            resolvedOwnerFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while updating role',
      );
    }

    const { flatRoleMaps: recomputedFlatRoleMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps'],
        },
      );

    return fromFlatRoleToRoleDto(
      findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: input.id,
        flatEntityMaps: recomputedFlatRoleMaps,
      }),
    );
  }

  public async saveRole({
    roleManifest,
    workspaceId,
    actingRoleIds,
    authContext,
  }: {
    roleManifest: RoleManifest;
    workspaceId: string;
    actingRoleIds?: string[];
    authContext?: WorkspaceAuthContext;
  }): Promise<RoleDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const {
      featureFlagsMap,
      billingEntitlements,
      ...dependencyFlatEntityMaps
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      ...ROLE_DOCUMENT_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS,
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
      'featureFlagsMap',
      'billingEntitlements',
    ]);

    const existingFlatRole = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: dependencyFlatEntityMaps.flatRoleMaps,
      universalIdentifier: roleManifest.universalIdentifier,
    });

    if (isDefined(existingFlatRole)) {
      validateRoleDocumentDoesNotLockOutActorOrThrow({
        flatRole: existingFlatRole,
        roleManifest,
        actingRoleIds,
      });
    }

    validateRoleDocumentOrThrow({
      roleManifest,
      flatObjectMetadataMaps: dependencyFlatEntityMaps.flatObjectMetadataMaps,
      flatFieldMetadataMaps: dependencyFlatEntityMaps.flatFieldMetadataMaps,
    });

    const canWriteRowLevelPermissions =
      await this.rowLevelPermissionPredicateService.hasRowLevelPermissionFeature(
        workspaceId,
      );

    const hasRowLevelPermissions = roleManifest.recordsPermissions.objects.some(
      ({ rowLevelRecordsPermissions }) =>
        isNonEmptyArray(rowLevelRecordsPermissions),
    );

    if (!canWriteRowLevelPermissions && hasRowLevelPermissions) {
      throw new RowLevelPermissionPredicateException(
        'Row level permission predicate feature is disabled',
        RowLevelPermissionPredicateExceptionCode.ROW_LEVEL_PERMISSION_FEATURE_DISABLED,
      );
    }

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigrationFromTo(
        {
          workspaceId,
          buildOptions: {
            isSystemBuild: false,
            inferDeletionFromMissingEntities: true,
            authContext,
            applicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
          },
          fromToAllFlatEntityMaps: buildRoleDocumentFromToFlatEntityMaps({
            roleManifest,
            existingFlatRole,
            flatEntityMaps: dependencyFlatEntityMaps,
            workspaceCustomApplicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
            canWriteRowLevelPermissions,
            now: new Date().toISOString(),
          }),
          // The builder mutates these maps, so it must not get the cache's own
          dependencyAllFlatEntityMaps: structuredClone(
            dependencyFlatEntityMaps,
          ),
          additionalCacheDataMaps: { featureFlagsMap, billingEntitlements },
          // A new role is addressed by the id the client chose for it
          idByUniversalIdentifierByMetadataName: isDefined(existingFlatRole)
            ? undefined
            : {
                role: {
                  [roleManifest.universalIdentifier]:
                    roleManifest.universalIdentifier,
                },
              },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        'Validation errors occurred while saving role',
      );
    }

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'rolesPermissions',
    ]);

    const { flatRoleMaps: savedFlatRoleMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatRoleMaps'],
        },
      );

    const savedFlatRole = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: savedFlatRoleMaps,
      universalIdentifier: roleManifest.universalIdentifier,
    });

    if (!isDefined(savedFlatRole)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_NOT_FOUND,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
      );
    }

    const [savedRole] = await this.findManyWithRelationsFromCache(
      [savedFlatRole],
      workspaceId,
    );

    return savedRole;
  }

  public async deleteRole({
    roleId,
    workspaceId,
    ownerFlatApplication,
    actingRoleIds,
  }: {
    roleId: string;
    workspaceId: string;
    ownerFlatApplication?: FlatApplication;
    actingRoleIds?: string[];
  }): Promise<RoleDTO> {
    const deletedRoles = await this.deleteManyRoles({
      ids: [roleId],
      workspaceId,
      isSystemBuild: false,
      ownerFlatApplication,
      actingRoleIds,
    });

    const [deletedRole] = deletedRoles;

    return deletedRole;
  }

  public async deleteManyRoles({
    ids,
    workspaceId,
    isSystemBuild = false,
    ownerFlatApplication,
    actingRoleIds,
  }: {
    ids: string[];
    workspaceId: string;
    isSystemBuild?: boolean;
    ownerFlatApplication?: FlatApplication;
    actingRoleIds?: string[];
  }): Promise<RoleDTO[]> {
    if (ids.length === 0) {
      return [];
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const resolvedOwnerFlatApplication =
      ownerFlatApplication ?? workspaceCustomFlatApplication;

    const {
      flatRoleMaps,
      flatRoleTargetMaps,
      flatAgentMaps,
      flatWebhookMaps,
      flatWorkflowMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatRoleMaps',
            'flatRoleTargetMaps',
            'flatAgentMaps',
            'flatWebhookMaps',
            'flatWorkflowMaps',
          ],
        },
      );

    const workspace = await this.workspaceRepository.findOne({
      where: {
        id: workspaceId,
      },
    });

    const defaultRoleId = workspace?.defaultRoleId;

    if (!isDefined(defaultRoleId)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.DEFAULT_ROLE_NOT_FOUND,
        PermissionsExceptionCode.DEFAULT_ROLE_NOT_FOUND,
        {
          userFriendlyMessage: msg`The default role for this workspace could not be found. Please contact support for assistance.`,
        },
      );
    }

    const rolesToDelete = [];

    for (const roleId of ids) {
      const flatRoleToDelete = fromDeleteRoleInputToFlatRoleOrThrow({
        flatRoleMaps,
        roleId,
      });

      validateRoleDeletionDoesNotLockOutActorOrThrow({
        flatRole: flatRoleToDelete,
        actingRoleIds,
      });

      if (defaultRoleId === roleId) {
        throw new PermissionsException(
          PermissionsExceptionMessage.DEFAULT_ROLE_CANNOT_BE_DELETED,
          PermissionsExceptionCode.DEFAULT_ROLE_CANNOT_BE_DELETED,
          {
            userFriendlyMessage: msg`The default role cannot be deleted as it is required for the workspace to function properly.`,
          },
        );
      }

      rolesToDelete.push(flatRoleToDelete);
    }

    const { flatRoleTargetsToCreate, flatRoleTargetsToDelete } =
      await this.buildRoleTargetsRebindToDefaultRole({
        roleIds: ids,
        defaultRoleId,
        workspaceId,
        workspaceCustomFlatApplication,
        flatRoleTargetMaps,
        flatRoleMaps,
        flatAgentMaps,
        flatWebhookMaps,
        flatWorkflowMaps,
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            role: {
              flatEntityToCreate: [],
              flatEntityToDelete: rolesToDelete,
              flatEntityToUpdate: [],
            },
            roleTarget: {
              flatEntityToCreate: flatRoleTargetsToCreate,
              flatEntityToDelete: flatRoleTargetsToDelete,
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild,
          applicationUniversalIdentifier:
            resolvedOwnerFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        `Multiple validation errors occurred while deleting role${ids.length > 1 ? 's' : ''}`,
      );
    }

    return rolesToDelete.map(fromFlatRoleToRoleDto);
  }

  private async buildRoleTargetsRebindToDefaultRole({
    roleIds,
    defaultRoleId,
    workspaceId,
    workspaceCustomFlatApplication,
    flatRoleTargetMaps,
    flatRoleMaps,
    flatAgentMaps,
    flatWebhookMaps,
    flatWorkflowMaps,
  }: {
    roleIds: string[];
    defaultRoleId: string;
    workspaceId: string;
    workspaceCustomFlatApplication: FlatApplication;
  } & Pick<
    AllFlatEntityMaps,
    | 'flatRoleTargetMaps'
    | 'flatRoleMaps'
    | 'flatAgentMaps'
    | 'flatWebhookMaps'
    | 'flatWorkflowMaps'
  >): Promise<{
    flatRoleTargetsToCreate: FlatRoleTarget[];
    flatRoleTargetsToDelete: FlatRoleTarget[];
  }> {
    const activeApiKeys = await Promise.all(
      roleIds.map((roleId) =>
        this.apiKeyRoleService.getApiKeysAssignedToRole(roleId, workspaceId),
      ),
    );

    const activeApiKeyIds = new Set(activeApiKeys.flat().map(({ id }) => id));

    const flatRoleTargetsToDelete = Object.values(
      flatRoleTargetMaps.byUniversalIdentifier,
    ).filter(
      (flatRoleTarget): flatRoleTarget is FlatRoleTarget =>
        isDefined(flatRoleTarget) && roleIds.includes(flatRoleTarget.roleId),
    );

    const flatRoleTargetsToCreate = flatRoleTargetsToDelete
      .filter(({ isSystemSideEffect }) => !isSystemSideEffect)
      .flatMap((flatRoleTarget) =>
        ROLE_TARGET_FOREIGN_KEY_PROPERTIES.flatMap(
          (targetMetadataForeignKey) => {
            const targetId = flatRoleTarget[targetMetadataForeignKey];

            if (
              !isDefined(targetId) ||
              (targetMetadataForeignKey === 'apiKeyId' &&
                !activeApiKeyIds.has(targetId))
            ) {
              return [];
            }

            return [
              fromCreateRoleTargetInputToFlatRoleTargetToCreate({
                createRoleTargetInput: {
                  roleId: defaultRoleId,
                  targetId,
                  targetMetadataForeignKey,
                },
                workspaceId,
                flatRoleTargetMaps,
                flatRoleMaps,
                flatAgentMaps,
                flatWebhookMaps,
                flatWorkflowMaps,
                flatApplication: workspaceCustomFlatApplication,
              }).flatRoleTargetToCreate,
            ];
          },
        ),
      );

    return { flatRoleTargetsToCreate, flatRoleTargetsToDelete };
  }
}
