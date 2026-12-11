import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { getColumnNameToFieldMetadataIdMap } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-column-name-to-field-metadata-id.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type PersonWorkspaceEntity } from 'src/modules/person/standard-objects/person.workspace-entity';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export type TimelineReadableFields = {
  canRead: boolean;
  select: string[];
  readableFieldNames: Set<string>;
};

export type TimelinePerson = Pick<PersonWorkspaceEntity, 'id'> &
  Partial<Pick<PersonWorkspaceEntity, 'name' | 'avatarUrl' | 'avatarFile'>>;

export type TimelineWorkspaceMember = Pick<
  WorkspaceMemberWorkspaceEntity,
  'id'
> &
  Partial<Pick<WorkspaceMemberWorkspaceEntity, 'name' | 'avatarUrl'>>;

@Injectable()
export class TimelineReadService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
    private readonly recordFieldPermissionsReadService: RecordFieldPermissionsReadService,
  ) {}

  async canReadSomeRecords(objectNameSingular: string): Promise<boolean> {
    const { permissionsPrincipals, objectIdByNameSingular } =
      getWorkspaceContext();

    return this.recordPermissionsReadService.canAccessSomeRecords({
      operationType: 'read',
      principals: permissionsPrincipals,
      objectMetadataId: objectIdByNameSingular[objectNameSingular],
    });
  }

  async findReadableFields({
    objectNameSingular,
    fieldNames,
  }: {
    objectNameSingular: string;
    fieldNames: string[];
  }): Promise<TimelineReadableFields> {
    if (!(await this.canReadSomeRecords(objectNameSingular))) {
      return { canRead: false, select: [], readableFieldNames: new Set() };
    }

    const {
      permissionsPrincipals,
      objectIdByNameSingular,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = getWorkspaceContext();
    const objectMetadataId = objectIdByNameSingular[objectNameSingular];
    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: objectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      return { canRead: false, select: [], readableFieldNames: new Set() };
    }

    const unreadableFieldMetadataIds =
      await this.recordFieldPermissionsReadService.findUnreadableFields({
        principals: permissionsPrincipals,
        objectMetadataId,
      });
    const flatFields = getFlatFieldsFromFlatObjectMetadata(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    );
    const relationFieldNames = new Set(
      flatFields
        .filter(isMorphOrRelationFlatFieldMetadata)
        .map(({ name }) => name),
    );
    const readableFieldNameById = new Map(
      flatFields
        .filter(
          ({ id, name }) =>
            fieldNames.includes(name) && !unreadableFieldMetadataIds.has(id),
        )
        .map(({ id, name }) => [id, name]),
    );

    return {
      canRead: true,
      select: Object.entries(
        getColumnNameToFieldMetadataIdMap(
          flatObjectMetadata,
          flatFieldMetadataMaps,
        ),
      )
        .filter(
          ([columnName, fieldMetadataId]) =>
            readableFieldNameById.has(fieldMetadataId) &&
            !relationFieldNames.has(columnName),
        )
        .map(([columnName]) => columnName),
      readableFieldNames: new Set(readableFieldNameById.values()),
    };
  }

  async findPeopleAndWorkspaceMembers({
    personIds,
    workspaceMemberIds,
  }: {
    personIds: string[];
    workspaceMemberIds: string[];
  }): Promise<{
    personById: Map<string, TimelinePerson>;
    workspaceMemberById: Map<string, TimelineWorkspaceMember>;
  }> {
    const [people, workspaceMembers] = await Promise.all([
      this.findReadableRecordsByIds<TimelinePerson>({
        objectNameSingular: 'person',
        ids: personIds,
        fieldNames: ['id', 'name', 'avatarUrl', 'avatarFile'],
      }),
      this.findReadableRecordsByIds<TimelineWorkspaceMember>({
        objectNameSingular: 'workspaceMember',
        ids: workspaceMemberIds,
        fieldNames: ['id', 'name', 'avatarUrl'],
      }),
    ]);

    return {
      personById: new Map(people.map((person) => [person.id, person])),
      workspaceMemberById: new Map(
        workspaceMembers.map((workspaceMember) => [
          workspaceMember.id,
          workspaceMember,
        ]),
      ),
    };
  }

  private async findReadableRecordsByIds<TRecord extends { id: string }>({
    objectNameSingular,
    ids,
    fieldNames,
  }: {
    objectNameSingular: string;
    ids: string[];
    fieldNames: string[];
  }): Promise<TRecord[]> {
    const uniqueIds = [...new Set(ids)];

    if (uniqueIds.length === 0) {
      return [];
    }

    const { canRead, readableFieldNames, select } =
      await this.findReadableFields({ objectNameSingular, fieldNames });

    if (!canRead || !readableFieldNames.has('id')) {
      return [];
    }

    return this.workspaceOrmManager
      .getRepository<TRecord>(objectNameSingular)
      .find({ where: { id: In(uniqueIds) }, select });
  }
}
