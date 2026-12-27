import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallChildRecordsService } from 'src/logic-functions/services/aircall-call-child-records.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type AircallPastCallLinkJob } from 'src/logic-functions/types/aircall-past-call-link-job.type';
import { buildFullName } from 'src/logic-functions/utils/build-full-name.util';
import { buildTwentyCallTitle } from 'src/logic-functions/utils/build-twenty-call-title.util';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';
import { isTwentyCallTitledByNumber } from 'src/logic-functions/utils/is-twenty-call-titled-by-number.util';

const CALLERS_PER_PAGE = 200;

type UnlinkedCaller = { id: string; handle?: string | null };

type LinkedCaller = {
  handle?: string | null;
  call?: { id: string; title?: string | null } | null;
  person?: {
    id: string;
    name?: { firstName?: string | null; lastName?: string | null } | null;
    companyId?: string | null;
  } | null;
};

export type AircallPastCallLinkOutcome = 'LINKED' | 'SKIPPED';

export class AircallPastCallLinkingService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly childRecordsService = new AircallCallChildRecordsService();
  private readonly applicationId = getApplicationIdOrThrow();

  async findUnlinkedCallersPageOrThrow({
    handles,
    after,
  }: {
    handles: string[];
    after?: string;
  }): Promise<{ callers: UnlinkedCaller[]; endCursor?: string }> {
    const { callParticipants } = await this.coreApiClient.query({
      callParticipants: {
        __args: {
          filter: {
            and: [
              { handle: { in: handles } },
              { personId: { is: 'NULL' } },
              { call: { applicationId: { eq: this.applicationId } } },
              {
                or: [
                  {
                    role: { eq: 'FROM' },
                    call: { direction: { eq: 'INBOUND' } },
                  },
                  {
                    role: { eq: 'TO' },
                    call: { direction: { eq: 'OUTBOUND' } },
                  },
                ],
              },
            ],
          },
          first: CALLERS_PER_PAGE,
          ...(isDefined(after) ? { after } : {}),
        },
        edges: { node: { id: true, handle: true } },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    });

    if (!isDefined(callParticipants)) {
      throw new AircallCallSyncError({
        message: 'Call participants query returned no connection',
      });
    }

    const { hasNextPage, endCursor } = callParticipants.pageInfo;

    if (hasNextPage && !isNonEmptyString(endCursor)) {
      throw new AircallCallSyncError({
        message: 'Call participants query has a next page but no cursor',
      });
    }

    return {
      callers: callParticipants.edges.map(
        ({ node }: { node: UnlinkedCaller }) => node,
      ),
      ...(hasNextPage ? { endCursor } : {}),
    };
  }

  // The caller is linked first, so two people who share a number never both get the call
  async linkCallOrThrow({
    callParticipantId,
    personId,
  }: AircallPastCallLinkJob): Promise<AircallPastCallLinkOutcome> {
    await this.coreApiClient.mutation({
      updateCallParticipants: {
        __args: {
          filter: { id: { eq: callParticipantId }, personId: { is: 'NULL' } },
          data: { personId },
        },
        id: true,
      },
    });

    const caller = await this.findLinkedCallerOrThrow({
      callParticipantId,
      personId,
    });

    if (!isDefined(caller?.call) || !isDefined(caller.person)) {
      return 'SKIPPED';
    }

    const { call, person, handle } = caller;

    await this.childRecordsService.createMissingTargetsOrThrow({
      callId: call.id,
      person: { id: person.id, companyId: person.companyId ?? null },
    });

    const personName = buildFullName([
      person.name?.firstName ?? null,
      person.name?.lastName ?? null,
    ]);

    if (
      isDefined(personName) &&
      isNonEmptyString(call.title) &&
      isNonEmptyString(handle) &&
      isTwentyCallTitledByNumber({ title: call.title, handle })
    ) {
      await this.replaceTitleOrThrow({
        callId: call.id,
        currentTitle: call.title,
        title: buildTwentyCallTitle(personName),
      });
    }

    return 'LINKED';
  }

  private async findLinkedCallerOrThrow({
    callParticipantId,
    personId,
  }: AircallPastCallLinkJob): Promise<LinkedCaller | undefined> {
    const { callParticipants } = await this.coreApiClient.query({
      callParticipants: {
        __args: {
          filter: { id: { eq: callParticipantId }, personId: { eq: personId } },
          first: 1,
        },
        edges: {
          node: {
            handle: true,
            call: { id: true, title: true },
            person: {
              id: true,
              name: { firstName: true, lastName: true },
              companyId: true,
            },
          },
        },
      },
    });

    if (!isDefined(callParticipants)) {
      throw new AircallCallSyncError({
        message: 'Call participants query returned no connection',
      });
    }

    return callParticipants.edges[0]?.node;
  }

  private async replaceTitleOrThrow({
    callId,
    currentTitle,
    title,
  }: {
    callId: string;
    currentTitle: string;
    title: string;
  }): Promise<void> {
    // The call comes last: once its title has changed, a retry no longer gets here
    await this.coreApiClient.mutation({
      updateCallRecordings: {
        __args: {
          filter: { callId: { eq: callId }, title: { eq: currentTitle } },
          data: { title },
        },
        id: true,
      },
    });
    await this.coreApiClient.mutation({
      updateCalls: {
        __args: {
          filter: { id: { eq: callId }, title: { eq: currentTitle } },
          data: { title },
        },
        id: true,
      },
    });
  }
}
