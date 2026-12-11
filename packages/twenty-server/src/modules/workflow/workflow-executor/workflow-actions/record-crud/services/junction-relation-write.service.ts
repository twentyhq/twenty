import { Injectable } from '@nestjs/common';

import { isNonEmptyArray } from 'twenty-shared/utils';
import { type ActorMetadata } from 'twenty-shared/types';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CreateManyRecordsService } from 'src/engine/core-modules/record-crud/services/create-many-records.service';
import { DeleteManyRecordsService } from 'src/engine/core-modules/record-crud/services/delete-many-records.service';
import { FindRecordsService } from 'src/engine/core-modules/record-crud/services/find-records.service';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type JunctionRelationWrite } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/types/junction-relation-write.type';
import { computeJunctionRecordChanges } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/compute-junction-record-changes.util';

type JunctionRelationWriteContext = {
  sourceRecordId: string;
  authContext: WorkspaceAuthContext;
  createdBy: ActorMetadata;
};

@Injectable()
export class JunctionRelationWriteService {
  constructor(
    private readonly findRecordsService: FindRecordsService,
    private readonly createManyRecordsService: CreateManyRecordsService,
    private readonly deleteManyRecordsService: DeleteManyRecordsService,
  ) {}

  async replaceJunctionRecords({
    junctionRelationWrites,
    ...context
  }: JunctionRelationWriteContext & {
    junctionRelationWrites: JunctionRelationWrite[];
  }): Promise<ToolOutput> {
    for (const junctionRelationWrite of junctionRelationWrites) {
      const output = await this.replaceJunctionRecordsOfField({
        junctionRelationWrite,
        ...context,
      });

      if (!output.success) {
        return output;
      }
    }

    return { success: true, message: 'Junction records replaced' };
  }

  private async replaceJunctionRecordsOfField({
    junctionRelationWrite: {
      junctionObjectNameSingular,
      sourceJoinColumnName,
      junctionRecords,
    },
    sourceRecordId,
    authContext,
    createdBy,
  }: JunctionRelationWriteContext & {
    junctionRelationWrite: JunctionRelationWrite;
  }): Promise<ToolOutput> {
    const existingJunctionRecordsOutput = await this.findRecordsService.execute(
      {
        objectName: junctionObjectNameSingular,
        filter: { [sourceJoinColumnName]: { eq: sourceRecordId } },
        authContext,
        shouldBuildEffectiveSelectFields: false,
      },
    );

    if (!existingJunctionRecordsOutput.success) {
      return existingJunctionRecordsOutput;
    }

    const { junctionRecordIdsToDelete, junctionRecordsToCreate } =
      computeJunctionRecordChanges({
        existingJunctionRecords:
          existingJunctionRecordsOutput.result?.records ?? [],
        desiredJunctionRecords: junctionRecords.map((junctionRecord) => ({
          ...junctionRecord,
          [sourceJoinColumnName]: sourceRecordId,
        })),
      });

    if (isNonEmptyArray(junctionRecordIdsToDelete)) {
      const deleteOutput = await this.deleteManyRecordsService.execute({
        objectName: junctionObjectNameSingular,
        filter: { id: { in: junctionRecordIdsToDelete } },
        authContext,
      });

      if (!deleteOutput.success) {
        return deleteOutput;
      }
    }

    if (!isNonEmptyArray(junctionRecordsToCreate)) {
      return { success: true, message: 'Junction records up to date' };
    }

    return this.createManyRecordsService.execute({
      objectName: junctionObjectNameSingular,
      objectRecords: junctionRecordsToCreate,
      authContext,
      createdBy,
    });
  }
}
