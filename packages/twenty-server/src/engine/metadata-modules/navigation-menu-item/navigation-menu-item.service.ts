import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { addFlatNavigationMenuItemToMapsAndUpdateIndex } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/add-flat-navigation-menu-item-to-maps-and-update-index.util';
import { computeNavigationMenuHomeResetOperations } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/compute-navigation-menu-home-reset-operations.util';
import { computeNavigationMenuItemRemovalOperations } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/compute-navigation-menu-item-removal-operations.util';
import { fromCreateNavigationMenuItemInputToFlatNavigationMenuItemToCreate } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/from-create-navigation-menu-item-input-to-flat-navigation-menu-item-to-create.util';
import { fromDeleteNavigationMenuItemInputToFlatNavigationMenuItemOrThrow } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/from-delete-navigation-menu-item-input-to-flat-navigation-menu-item-or-throw.util';
import { fromFlatNavigationMenuItemToNavigationMenuItemDto } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/from-flat-navigation-menu-item-to-navigation-menu-item-dto.util';
import { fromUpdateNavigationMenuItemInputToFlatNavigationMenuItemToUpdateOrThrow } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/from-update-navigation-menu-item-input-to-flat-navigation-menu-item-to-update-or-throw.util';
import { type CreateNavigationMenuItemInput } from 'src/engine/metadata-modules/navigation-menu-item/dtos/create-navigation-menu-item.input';
import { type NavigationMenuItemDTO } from 'src/engine/metadata-modules/navigation-menu-item/dtos/navigation-menu-item.dto';
import { RecordIdentifierDTO } from 'src/engine/metadata-modules/navigation-menu-item/dtos/record-identifier.dto';
import {
  type UpdateNavigationMenuItemInput,
  type UpdateOneNavigationMenuItemInput,
} from 'src/engine/metadata-modules/navigation-menu-item/dtos/update-navigation-menu-item.input';
import { NavigationMenuItemType } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-type.enum';
import { getNavigationMenuItemCreationRank } from 'src/engine/metadata-modules/navigation-menu-item/utils/get-navigation-menu-item-creation-rank.util';
import {
  NavigationMenuItemException,
  NavigationMenuItemExceptionCode,
} from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.exception';
import { NavigationMenuItemAccessService } from 'src/engine/metadata-modules/navigation-menu-item/services/navigation-menu-item-access.service';
import { NavigationMenuItemRecordIdentifierService } from 'src/engine/metadata-modules/navigation-menu-item/services/navigation-menu-item-record-identifier.service';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';
import { buildStandardFlatNavigationMenuItemMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/navigation-menu-item/build-standard-flat-navigation-menu-item-maps.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';

@Injectable()
export class NavigationMenuItemService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    private readonly navigationMenuItemAccessService: NavigationMenuItemAccessService,
    private readonly navigationMenuItemRecordIdentifierService: NavigationMenuItemRecordIdentifierService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async findAll({
    workspaceId,
    userWorkspaceId,
    scope = 'all',
    parentId,
    type,
    limit,
  }: {
    workspaceId: string;
    userWorkspaceId?: string;
    scope?: 'all' | 'workspace' | 'user';
    parentId?: string;
    type?: NavigationMenuItemType;
    limit?: number;
  }): Promise<NavigationMenuItemDTO[]> {
    const { flatNavigationMenuItemMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatNavigationMenuItemMaps'],
        },
      );

    const isPageLayoutVisibleToCaller =
      await this.metadataVisibilityService.buildIsPageLayoutVisibleToCaller({
        workspaceId,
      });

    const filtered = Object.values(
      flatNavigationMenuItemMaps.byUniversalIdentifier,
    )
      .filter((item): item is NonNullable<typeof item> => {
        if (!isDefined(item)) {
          return false;
        }

        const itemIsUserScoped = isDefined(item.userWorkspaceId);

        // Default scope returns workspace items + the caller's own user items.
        if (scope === 'all') {
          return !itemIsUserScoped || item.userWorkspaceId === userWorkspaceId;
        }

        if (scope === 'workspace') {
          return !itemIsUserScoped;
        }

        // scope === 'user'
        return itemIsUserScoped && item.userWorkspaceId === userWorkspaceId;
      })
      .filter((item) => isPageLayoutVisibleToCaller(item.pageLayoutId))
      .filter((item) => !isDefined(parentId) || item.parentId === parentId)
      .filter((item) => !isDefined(type) || item.type === type)
      .sort((a, b) => a.position - b.position);

    const bounded = isDefined(limit) ? filtered.slice(0, limit) : filtered;

    return bounded.map(fromFlatNavigationMenuItemToNavigationMenuItemDto);
  }

  async findById({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<NavigationMenuItemDTO | null> {
    const { flatNavigationMenuItemMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatNavigationMenuItemMaps'],
        },
      );

    const flatNavigationMenuItem = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatNavigationMenuItemMaps,
    });

    if (!isDefined(flatNavigationMenuItem)) {
      return null;
    }

    const isPageLayoutVisibleToCaller =
      await this.metadataVisibilityService.buildIsPageLayoutVisibleToCaller({
        workspaceId,
      });

    if (!isPageLayoutVisibleToCaller(flatNavigationMenuItem.pageLayoutId)) {
      return null;
    }

    return fromFlatNavigationMenuItemToNavigationMenuItemDto(
      flatNavigationMenuItem,
    );
  }

  async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<NavigationMenuItemDTO> {
    const navigationMenuItem = await this.findById({ id, workspaceId });

    if (!isDefined(navigationMenuItem)) {
      throw new NavigationMenuItemException(
        'Navigation menu item not found',
        NavigationMenuItemExceptionCode.NAVIGATION_MENU_ITEM_NOT_FOUND,
      );
    }

    return navigationMenuItem;
  }

  async create({
    input,
    workspaceId,
    authUserWorkspaceId,
    authContext,
  }: {
    input: CreateNavigationMenuItemInput;
    workspaceId: string;
    authUserWorkspaceId?: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<NavigationMenuItemDTO> {
    const createdItems = await this.createMany({
      inputs: [input],
      workspaceId,
      authUserWorkspaceId,
      authContext,
    });

    const created = createdItems[0];

    if (!isDefined(created)) {
      throw new NavigationMenuItemException(
        'Failed to create navigation menu item',
        NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
      );
    }

    return created;
  }

  async createMany({
    inputs,
    workspaceId,
    authUserWorkspaceId,
    authContext,
  }: {
    inputs: CreateNavigationMenuItemInput[];
    workspaceId: string;
    authUserWorkspaceId?: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<NavigationMenuItemDTO[]> {
    if (inputs.length === 0) {
      return [];
    }

    for (const input of inputs) {
      await this.navigationMenuItemAccessService.canUserCreateNavigationMenuItem(
        {
          userWorkspaceId: authUserWorkspaceId,
          inputUserWorkspaceId: input.userWorkspaceId,
        },
      );
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const {
      flatNavigationMenuItemMaps: existingFlatNavigationMenuItemMaps,
      flatObjectMetadataMaps,
      flatViewMaps,
      flatPageLayoutMaps,
      flatAgentChatChannelMaps,
      flatWorkflowMaps,
      flatAgentMaps,
    } = await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
      {
        workspaceId,
        flatMapsKeys: [
          'flatNavigationMenuItemMaps',
          'flatObjectMetadataMaps',
          'flatViewMaps',
          'flatPageLayoutMaps',
          'flatAgentChatChannelMaps',
          'flatWorkflowMaps',
          'flatAgentMaps',
        ],
      },
    );

    const optimisticFlatNavigationMenuItemMaps = structuredClone(
      existingFlatNavigationMenuItemMaps,
    );

    const parentsFirst = [...inputs].sort(
      (a, b) =>
        getNavigationMenuItemCreationRank(a.type) -
        getNavigationMenuItemCreationRank(b.type),
    );

    const flatEntityByInput = new Map<
      CreateNavigationMenuItemInput,
      FlatNavigationMenuItem
    >();

    const flatNavigationMenuItemsToCreate = parentsFirst.map((input) => {
      const normalizedInput: CreateNavigationMenuItemInput = {
        ...input,
        userWorkspaceId:
          isDefined(input.userWorkspaceId) && isDefined(authUserWorkspaceId)
            ? authUserWorkspaceId
            : input.userWorkspaceId,
      };

      const flatNavigationMenuItemToCreate =
        fromCreateNavigationMenuItemInputToFlatNavigationMenuItemToCreate({
          createNavigationMenuItemInput: normalizedInput,
          workspaceId,
          flatApplication: workspaceCustomFlatApplication,
          flatNavigationMenuItemMaps: optimisticFlatNavigationMenuItemMaps,
          flatObjectMetadataMaps,
          flatViewMaps,
          flatPageLayoutMaps,
          flatAgentChatChannelMaps,
          flatWorkflowMaps,
          flatAgentMaps,
        });

      addFlatNavigationMenuItemToMapsAndUpdateIndex({
        flatNavigationMenuItem: flatNavigationMenuItemToCreate,
        flatNavigationMenuItemMaps: optimisticFlatNavigationMenuItemMaps,
      });

      flatEntityByInput.set(input, flatNavigationMenuItemToCreate);

      return flatNavigationMenuItemToCreate;
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            navigationMenuItem: {
              flatEntityToCreate: flatNavigationMenuItemsToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while creating navigation menu items',
      );
    }

    const { flatNavigationMenuItemMaps: recomputedFlatNavigationMenuItemMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatNavigationMenuItemMaps'],
        },
      );

    return inputs.map((input) =>
      fromFlatNavigationMenuItemToNavigationMenuItemDto(
        findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityId: flatEntityByInput.get(input)!.id,
          flatEntityMaps: recomputedFlatNavigationMenuItemMaps,
        }),
      ),
    );
  }

  async update({
    input,
    workspaceId,
    authUserWorkspaceId,
  }: {
    input: UpdateNavigationMenuItemInput & { id: string };
    workspaceId: string;
    authUserWorkspaceId?: string;
  }): Promise<NavigationMenuItemDTO> {
    const { id, ...update } = input;

    const updatedItems = await this.updateMany({
      inputs: [{ id, update }],
      workspaceId,
      authUserWorkspaceId,
    });

    const updated = updatedItems[0];

    if (!isDefined(updated)) {
      throw new NavigationMenuItemException(
        'Failed to update navigation menu item',
        NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
      );
    }

    return updated;
  }

  async updateMany({
    inputs,
    workspaceId,
    authUserWorkspaceId,
  }: {
    inputs: UpdateOneNavigationMenuItemInput[];
    workspaceId: string;
    authUserWorkspaceId?: string;
  }): Promise<NavigationMenuItemDTO[]> {
    if (inputs.length === 0) {
      return [];
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const {
      flatNavigationMenuItemMaps: existingFlatNavigationMenuItemMaps,
      flatPageLayoutMaps,
    } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatNavigationMenuItemMaps', 'flatPageLayoutMaps'],
        },
      );

    const flatNavigationMenuItemsToUpdate: FlatNavigationMenuItem[] = [];

    for (const { id, update } of inputs) {
      const updateInput: UpdateNavigationMenuItemInput & { id: string } = {
        ...update,
        id,
      };

      const existingNavigationMenuItem = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: id,
        flatEntityMaps: existingFlatNavigationMenuItemMaps,
      });

      if (isDefined(existingNavigationMenuItem)) {
        await this.navigationMenuItemAccessService.canUserUpdateNavigationMenuItem(
          {
            userWorkspaceId: authUserWorkspaceId,
            existingUserWorkspaceId: existingNavigationMenuItem.userWorkspaceId,
          },
        );
      }

      flatNavigationMenuItemsToUpdate.push(
        fromUpdateNavigationMenuItemInputToFlatNavigationMenuItemToUpdateOrThrow(
          {
            flatNavigationMenuItemMaps: existingFlatNavigationMenuItemMaps,
            flatPageLayoutMaps,
            updateNavigationMenuItemInput: updateInput,
            workspaceCustomApplicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
          },
        ),
      );
    }

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            navigationMenuItem: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: flatNavigationMenuItemsToUpdate,
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while updating navigation menu items',
      );
    }

    const { flatNavigationMenuItemMaps: recomputedFlatNavigationMenuItemMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatNavigationMenuItemMaps'],
        },
      );

    return inputs.map(({ id }) =>
      fromFlatNavigationMenuItemToNavigationMenuItemDto(
        findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityId: id,
          flatEntityMaps: recomputedFlatNavigationMenuItemMaps,
        }),
      ),
    );
  }

  async delete({
    id,
    workspaceId,
    authUserWorkspaceId,
  }: {
    id: string;
    workspaceId: string;
    authUserWorkspaceId?: string;
  }): Promise<NavigationMenuItemDTO> {
    const deletedItems = await this.deleteMany({
      ids: [id],
      workspaceId,
      authUserWorkspaceId,
    });

    const deleted = deletedItems[0];

    if (!isDefined(deleted)) {
      throw new NavigationMenuItemException(
        'Failed to delete navigation menu item',
        NavigationMenuItemExceptionCode.NAVIGATION_MENU_ITEM_NOT_FOUND,
      );
    }

    return deleted;
  }

  async deleteMany({
    ids,
    workspaceId,
    authUserWorkspaceId,
  }: {
    ids: string[];
    workspaceId: string;
    authUserWorkspaceId?: string;
  }): Promise<NavigationMenuItemDTO[]> {
    if (ids.length === 0) {
      return [];
    }

    const uniqueOrderedIds: string[] = [];
    const seenId = new Set<string>();

    for (const id of ids) {
      if (!seenId.has(id)) {
        seenId.add(id);
        uniqueOrderedIds.push(id);
      }
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const { flatNavigationMenuItemMaps: existingFlatNavigationMenuItemMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatNavigationMenuItemMaps'],
        },
      );

    const rootNavigationMenuItems: FlatNavigationMenuItem[] = [];

    for (const requestedId of uniqueOrderedIds) {
      const flatNavigationMenuItemRoot =
        fromDeleteNavigationMenuItemInputToFlatNavigationMenuItemOrThrow({
          flatNavigationMenuItemMaps: existingFlatNavigationMenuItemMaps,
          navigationMenuItemId: requestedId,
        });

      await this.navigationMenuItemAccessService.canUserDeleteNavigationMenuItem(
        {
          userWorkspaceId: authUserWorkspaceId,
          existingUserWorkspaceId: flatNavigationMenuItemRoot.userWorkspaceId,
        },
      );

      rootNavigationMenuItems.push(flatNavigationMenuItemRoot);
    }

    const { flatEntityToDelete, flatEntityToUpdate } =
      computeNavigationMenuItemRemovalOperations({
        rootNavigationMenuItems,
        childrenByUserWorkspaceIdAndParentId:
          existingFlatNavigationMenuItemMaps.byUserWorkspaceIdAndParentId,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        now: new Date().toISOString(),
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            navigationMenuItem: {
              flatEntityToCreate: [],
              flatEntityToDelete,
              flatEntityToUpdate,
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while deleting navigation menu items',
      );
    }

    const updatedById = new Map(
      flatEntityToUpdate.map((flatEntity) => [flatEntity.id, flatEntity]),
    );

    return rootNavigationMenuItems.map((rootNavigationMenuItem) =>
      fromFlatNavigationMenuItemToNavigationMenuItemDto(
        updatedById.get(rootNavigationMenuItem.id) ?? rootNavigationMenuItem,
      ),
    );
  }

  async resetHomeToDefault({
    workspaceId,
    authUserWorkspaceId,
  }: {
    workspaceId: string;
    authUserWorkspaceId?: string;
  }): Promise<NavigationMenuItemDTO[]> {
    await this.navigationMenuItemAccessService.canUserUpdateNavigationMenuItem({
      userWorkspaceId: authUserWorkspaceId,
      existingUserWorkspaceId: null,
    });

    const { workspaceCustomFlatApplication, twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const { flatNavigationMenuItemMaps, flatViewMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatNavigationMenuItemMaps', 'flatViewMaps'],
        },
      );

    const now = new Date().toISOString();
    const standardFlatNavigationMenuItemMaps =
      buildStandardFlatNavigationMenuItemMaps({
        now,
        workspaceId,
        twentyStandardApplicationId: twentyStandardFlatApplication.id,
        dependencyFlatEntityMaps: { flatViewMaps },
      });

    const { flatEntityToDelete, flatEntityToUpdate } =
      computeNavigationMenuHomeResetOperations({
        navigationMenuItems: Object.values(
          flatNavigationMenuItemMaps.byUniversalIdentifier,
        ).filter(isDefined),
        standardNavigationMenuItems: Object.values(
          standardFlatNavigationMenuItemMaps.byUniversalIdentifier,
        ).filter(isDefined),
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        now,
      });

    if (flatEntityToDelete.length > 0 || flatEntityToUpdate.length > 0) {
      const validateAndBuildResult =
        await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
          {
            allFlatEntityOperationByMetadataName: {
              navigationMenuItem: {
                flatEntityToCreate: [],
                flatEntityToDelete,
                flatEntityToUpdate,
              },
            },
            workspaceId,
            isSystemBuild: false,
            applicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
          },
        );

      if (validateAndBuildResult.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(
          validateAndBuildResult,
          'Multiple validation errors occurred while resetting the Home navigation menu',
        );
      }
    }

    return this.findAll({ workspaceId, scope: 'workspace' });
  }

  async findTargetRecord({
    targetRecordId,
    targetObjectMetadataId,
    workspaceId,
    authContext,
  }: {
    targetRecordId: string;
    targetObjectMetadataId: string;
    workspaceId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<RecordIdentifierDTO | null> {
    try {
      return await this.navigationMenuItemRecordIdentifierService.resolveRecordIdentifier(
        {
          targetRecordId,
          targetObjectMetadataId,
          workspaceId,
          authContext,
        },
      );
    } catch (error: unknown) {
      if (error instanceof PermissionsException) {
        return null;
      }
      throw error;
    }
  }
}
