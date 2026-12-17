/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { type ObjectRecordsOperationType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type AccessGroupWithoutCompactId } from 'src/engine/permissions/internal/access-group/types/access-group-without-compact-id.type';
import { buildPrincipalsRelatedRecordPathAccessGroupsOrThrow } from 'src/engine/permissions/internal/access-group/utils/build-principals-related-record-path-access-groups-or-throw.util';
import { buildRoleAccessGroupsOrThrow } from 'src/engine/permissions/internal/access-group/utils/build-role-access-groups-or-throw.util';
import { resolveRlsWorkspaceMember } from 'src/engine/permissions/internal/rls/utils/resolve-rls-workspace-member.util';
import {
  type PermissionsMetadataMaps,
  type PermissionsObjectAccessRequest,
} from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { canRelatedRecordPathExtendAccess } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access.util';
import { AccessGroupReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/access-group-read.repository';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

@Injectable()
export class AccessGroupReadService {
  constructor(
    private readonly accessGroupReadRepository: AccessGroupReadRepository,
  ) {}

  async findPrincipalsAccessGroupCompactIds({
    principals,
    metadataMaps,
    objectMetadataId,
    operationType,
  }: {
    principals: Pick<
      PermissionsPrincipalsWithRolesContext,
      'workspaceId' | 'mainPrincipal'
    >;
    metadataMaps: PermissionsMetadataMaps;
    objectMetadataId: string;
    operationType: ObjectRecordsOperationType;
  }): Promise<number[]> {
    const { workspaceId } = principals;
    const { rolesPermissions, flatFieldMetadataMaps } = metadataMaps;
    const workspaceMembers = [
      resolveRlsWorkspaceMember({ principals, metadataMaps }),
    ].filter(isDefined);

    return this.findCompactIds({
      workspaceId,
      accessGroups: principals.mainPrincipal.roleIds.flatMap((roleId) =>
        buildRoleAccessGroupsOrThrow({
          objectMetadataId,
          objectRecordsPermissions:
            rolesPermissions[roleId]?.objects[objectMetadataId],
          operationTypes: [operationType],
          workspaceMembers,
          flatFieldMetadataMaps,
        }),
      ),
    });
  }

  async findPrincipalsRelatedRecordPathAccessGroupCompactIds(
    request: PermissionsObjectAccessRequest,
  ): Promise<number[]> {
    return this.findCompactIds({
      workspaceId: request.principals.workspaceId,
      accessGroups: this.buildPrincipalsRelatedRecordPathAccessGroups(request),
    });
  }

  async findPrincipalsRelatedRecordPathAccessGroupCompactIdsShowingFields({
    request,
    sourceFields,
  }: {
    request: PermissionsObjectAccessRequest;
    sourceFields: {
      sourceObjectMetadataId: string | null;
      sourceFieldMetadataId: string;
    }[];
  }): Promise<number[][]> {
    const accessGroups =
      this.buildPrincipalsRelatedRecordPathAccessGroups(request);

    return Promise.all(
      sourceFields.map(({ sourceObjectMetadataId, sourceFieldMetadataId }) =>
        this.findCompactIds({
          workspaceId: request.principals.workspaceId,
          accessGroups: accessGroups.filter(
            ({ objectMetadataId, unreadableFieldIds }) =>
              isDefined(sourceObjectMetadataId) &&
              (objectMetadataId !== sourceObjectMetadataId ||
                !unreadableFieldIds.includes(sourceFieldMetadataId)),
          ),
        }),
      ),
    );
  }

  private buildPrincipalsRelatedRecordPathAccessGroups(
    request: PermissionsObjectAccessRequest,
  ): AccessGroupWithoutCompactId[] {
    if (!canRelatedRecordPathExtendAccess(request)) {
      return [];
    }

    return buildPrincipalsRelatedRecordPathAccessGroupsOrThrow({
      request,
      workspaceMembers: [resolveRlsWorkspaceMember(request)].filter(isDefined),
      flatFieldMetadataMaps: request.metadataMaps.flatFieldMetadataMaps,
    });
  }

  private async findCompactIds({
    workspaceId,
    accessGroups,
  }: {
    workspaceId: string;
    accessGroups: AccessGroupWithoutCompactId[];
  }): Promise<number[]> {
    if (!isNonEmptyArray(accessGroups)) {
      return [];
    }

    return this.accessGroupReadRepository.findCompactIdsByGroupHashes({
      workspaceId,
      groupHashes: accessGroups.map(({ groupHash }) => groupHash),
    });
  }
}
