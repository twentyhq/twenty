import { Injectable } from '@nestjs/common';

import { isNonEmptyArray } from 'twenty-shared/utils';
import { In, IsNull } from 'typeorm';

import { isStandardObject } from 'src/engine/metadata-modules/flat-object-metadata/utils/is-standard-object.util';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { getWorkspaceRepositoryWithOptionalTransaction } from 'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { CALL_PARTICIPANT_PERSON_HANDLE_FIELD } from 'src/modules/call/call-participant-manager/constants/call-participant-person-handle-field.constant';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';
import { MatchParticipantService } from 'src/modules/match-participant/match-participant.service';

@Injectable()
export class CallParticipantMatchingService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly matchParticipantService: MatchParticipantService<CallParticipantWorkspaceEntity>,
  ) {}

  public async matchCallParticipants({
    callIds,
    workspaceId,
  }: {
    callIds: string[];
    workspaceId: string;
  }): Promise<void> {
    if (!isNonEmptyArray(callIds)) {
      return;
    }

    await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      async (transactionScope) => {
        if (
          !isStandardObject({
            flatObjectMetadataMaps:
              getWorkspaceContext().flatObjectMetadataMaps,
            nameSingular: 'callParticipant',
          })
        ) {
          return;
        }

        const unlinkedParticipants =
          await getWorkspaceRepositoryWithOptionalTransaction<CallParticipantWorkspaceEntity>(
            {
              objectMetadataName: 'callParticipant',
              transactionScope,
              workspaceOrmManager: this.workspaceOrmManager,
              shouldBypassPermissionChecks: true,
            },
          ).find({ where: { callId: In(callIds), personId: IsNull() } });

        await this.matchParticipantService.matchParticipants({
          participants: unlinkedParticipants,
          sourceRecordIds: callIds,
          objectMetadataName: 'callParticipant',
          matchWith: 'personOnly',
          personHandleField: CALL_PARTICIPANT_PERSON_HANDLE_FIELD,
          transactionScope,
        });
      },
      buildSystemAuthContext(workspaceId),
    );
  }
}
