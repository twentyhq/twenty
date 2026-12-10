import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In, IsNull } from 'typeorm';

import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { getWorkspaceRepositoryWithOptionalTransaction } from 'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { CALL_PARTICIPANT_PERSON_HANDLE_FIELD } from 'src/modules/call/call-participant-manager/constants/call-participant-person-handle-field.constant';
import { withCanonicalPhoneHandles } from 'src/modules/call/call-participant-manager/utils/with-canonical-phone-handles.util';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';
import { MatchParticipantService } from 'src/modules/match-participant/match-participant.service';
import { canonicalPhoneSql } from 'src/modules/match-participant/person-handle-field/utils/canonical-phone-sql.util';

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
        if (!this.hasCallObjects()) {
          return;
        }

        const unlinkedParticipants = await this.getParticipantRepository(
          transactionScope,
        ).find({
          where: {
            callId: In(callIds),
            personId: IsNull(),
            workspaceMemberId: IsNull(),
          },
        });

        await this.matchParticipantsOnPhones({
          participants: unlinkedParticipants,
          callIds,
          transactionScope,
        });
      },
      buildSystemAuthContext(workspaceId),
    );
  }

  public async matchCallParticipantsForPersonHandles({
    handles,
    changedPersonIds,
    workspaceId,
  }: {
    handles: string[];
    changedPersonIds: string[];
    workspaceId: string;
  }): Promise<void> {
    if (!isNonEmptyArray(handles)) {
      return;
    }

    await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      async (transactionScope) => {
        if (!this.hasCallObjects()) {
          return;
        }

        const participantsWithHandle = await this.getParticipantRepository(
          transactionScope,
        )
          .createQueryBuilder('participant')
          .where(
            `${canonicalPhoneSql({ number: '"participant"."handle"' })} = ANY(:handles)`,
            { handles },
          )
          .getMany<CallParticipantWorkspaceEntity>();

        // links the creator passed to someone else, or to a member, stand
        const participantsToRematch = participantsWithHandle.filter(
          (participant) =>
            isDefined(participant.personId)
              ? changedPersonIds.includes(participant.personId)
              : !isDefined(participant.workspaceMemberId),
        );

        if (!isNonEmptyArray(participantsToRematch)) {
          return;
        }

        await this.matchParticipantsOnPhones({
          participants: participantsToRematch,
          callIds: participantsToRematch.map(
            (participant) => participant.callId,
          ),
          transactionScope,
        });
      },
      buildSystemAuthContext(workspaceId),
    );
  }

  private async matchParticipantsOnPhones({
    participants,
    callIds,
    transactionScope,
  }: {
    participants: CallParticipantWorkspaceEntity[];
    callIds: string[];
    transactionScope: WorkspaceTransactionScope;
  }): Promise<void> {
    await this.matchParticipantService.matchParticipants({
      participants: withCanonicalPhoneHandles(participants),
      sourceRecordIds: callIds,
      objectMetadataName: 'callParticipant',
      matchWith: 'personOnly',
      personHandleField: CALL_PARTICIPANT_PERSON_HANDLE_FIELD,
      transactionScope,
    });
  }

  // TODO: remove once the 2.72 call objects sync has left the cross-upgrade window
  private hasCallObjects(): boolean {
    return isDefined(
      getWorkspaceContext().objectIdByNameSingular.callParticipant,
    );
  }

  private getParticipantRepository(
    transactionScope: WorkspaceTransactionScope,
  ) {
    return getWorkspaceRepositoryWithOptionalTransaction<CallParticipantWorkspaceEntity>(
      {
        objectMetadataName: 'callParticipant',
        transactionScope,
        workspaceOrmManager: this.workspaceOrmManager,
        shouldBypassPermissionChecks: true,
      },
    );
  }
}
