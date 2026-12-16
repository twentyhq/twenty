import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { In, type FindOptionsWhere } from 'typeorm';

import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';
import {
  findRelationPathsToPerson,
  type RelationPathToPerson,
} from 'src/engine/core-modules/related-person-ids/utils/find-relation-paths-to-person.util';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const PERSON_OBJECT_NAME_SINGULAR = 'person';

type RelationWalkRecord = { id: string } & Record<string, unknown>;

@Injectable()
export class RelatedPersonIdsService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async getRelatedPersonIds({
    workspaceId,
    objectNameSingular,
    recordId,
  }: {
    workspaceId: string;
    objectNameSingular: string;
    recordId: string;
  }): Promise<string[]> {
    if (objectNameSingular === PERSON_OBJECT_NAME_SINGULAR) {
      return [recordId];
    }

    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

    const relationPaths = findRelationPathsToPerson({
      rootObjectNameSingular: objectNameSingular,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    if (relationPaths.length === 0) {
      return [];
    }

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const personIds = new Set<string>();

      for (const relationPath of relationPaths) {
        const personIdsForPath = await this.walkRelationPath({
          recordId,
          relationPath,
        });

        personIdsForPath.forEach((personId) => personIds.add(personId));
      }

      return [...personIds];
    }, getWorkspaceAuthContext());
  }

  async isRecordReadable({
    objectNameSingular,
    recordId,
  }: {
    objectNameSingular: string;
    recordId: string;
  }): Promise<boolean> {
    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const repository =
        this.workspaceOrmManager.getRepository<RelationWalkRecord>(
          objectNameSingular,
        );

      if (!(await repository.canReadSomeRecords())) {
        return false;
      }

      const record = await repository.findOne({
        where: { id: recordId },
        select: { id: true },
      });

      return isDefined(record);
    }, getWorkspaceAuthContext());
  }

  private async filterReadableRecordIds({
    objectNameSingular,
    recordIds,
  }: {
    objectNameSingular: string;
    recordIds: string[];
  }): Promise<string[]> {
    if (recordIds.length === 0) {
      return [];
    }

    const repository =
      this.workspaceOrmManager.getRepository<RelationWalkRecord>(
        objectNameSingular,
      );

    if (!(await repository.canReadSomeRecords())) {
      return [];
    }

    const records = await repository.find({
      where: { id: In(recordIds) },
      select: { id: true },
    });

    return records.map((record) => record.id);
  }

  private async canReadJoinColumn({
    repository,
    joinColumnName,
  }: {
    repository: WorkspaceRepository<RelationWalkRecord>;
    joinColumnName: string;
  }): Promise<boolean> {
    if (!(await repository.canReadSomeRecords())) {
      return false;
    }

    const readableColumns = await repository.findReadableColumnsSelect();

    return isDefined(readableColumns[joinColumnName]);
  }

  private async walkRelationPath({
    recordId,
    relationPath,
  }: {
    recordId: string;
    relationPath: RelationPathToPerson;
  }): Promise<string[]> {
    let currentIds = [recordId];

    for (const hop of relationPath) {
      if (currentIds.length === 0) {
        return [];
      }

      const repository =
        this.workspaceOrmManager.getRepository<RelationWalkRecord>(
          hop.queryObjectNameSingular,
        );

      if (
        !(await this.canReadJoinColumn({
          repository,
          joinColumnName: hop.joinColumnName,
        }))
      ) {
        return [];
      }

      if (hop.direction === RelationType.MANY_TO_ONE) {
        const records = await repository.find({
          where: { id: In(currentIds) } as FindOptionsWhere<RelationWalkRecord>,
          select: [hop.joinColumnName],
        });

        currentIds = await this.filterReadableRecordIds({
          objectNameSingular: hop.targetObjectNameSingular,
          recordIds: [
            ...new Set(
              records
                .map((record) => record[hop.joinColumnName])
                .filter(
                  (value): value is string =>
                    typeof value === 'string' && isDefined(value),
                ),
            ),
          ],
        });
      } else {
        const records = await repository.find({
          where: {
            [hop.joinColumnName]: In(currentIds),
          } as FindOptionsWhere<RelationWalkRecord>,
          select: { id: true },
        });

        currentIds = [...new Set(records.map((record) => record.id))];
      }
    }

    return currentIds;
  }
}
