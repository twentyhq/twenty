import { Injectable } from '@nestjs/common';

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In, IsNull } from 'typeorm';

import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { isStandardObjectInWorkspaceContext } from 'src/engine/twenty-orm/utils/is-standard-object-in-workspace-context.util';
import { getWorkspaceRepositoryWithOptionalTransaction } from 'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';
import { MatchParticipantService } from 'src/modules/match-participant/match-participant.service';
import { PersonHandleFieldService } from 'src/modules/match-participant/person-handle-field/person-handle-field.service';
import { type PersonHandleField } from 'src/modules/match-participant/person-handle-field/types/person-handle-field.type';

@Injectable()
export class CallParticipantMatchingService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly matchParticipantService: MatchParticipantService<CallParticipantWorkspaceEntity>,
    private readonly personHandleFieldService: PersonHandleFieldService,
  ) {}

  // Calls have no channel to name a handle field, so they always match on the person's phones
  public async findPersonHandleField(
    workspaceId: string,
  ): Promise<PersonHandleField | null> {
    return this.personHandleFieldService.findByUniversalIdentifier({
      workspaceId,
      fieldUniversalIdentifier:
        STANDARD_OBJECTS.person.fields.phones.universalIdentifier,
    });
  }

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

    const personHandleField = await this.findPersonHandleField(workspaceId);

    if (!isDefined(personHandleField)) {
      return;
    }

    await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      async (transactionScope) => {
        if (!isStandardObjectInWorkspaceContext('callParticipant')) {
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
          personHandleField,
          transactionScope,
        });
      },
      buildSystemAuthContext(workspaceId),
    );
  }

  public async matchCallParticipantsForChangedPeople({
    workspaceId,
    handles,
    changedPersonIds,
  }: {
    workspaceId: string;
    handles: string[];
    changedPersonIds: string[];
  }): Promise<void> {
    const personHandleField = await this.findPersonHandleField(workspaceId);

    if (!isDefined(personHandleField)) {
      return;
    }

    await this.matchParticipantService.matchParticipantsForPersonHandles({
      objectMetadataName: 'callParticipant',
      personHandleField,
      handles,
      changedPersonIds,
      workspaceId,
    });
  }
}
