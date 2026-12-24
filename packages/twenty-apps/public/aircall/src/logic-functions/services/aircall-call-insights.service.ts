import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallChildRecordsService } from 'src/logic-functions/services/aircall-call-child-records.service';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type TwentyCallInsights } from 'src/logic-functions/types/twenty-call-insights.type';
import { type TwentyCallWithParticipants } from 'src/logic-functions/types/twenty-call-with-participants.type';
import { buildRecordsWithDeletedFilter } from 'src/logic-functions/utils/build-records-with-deleted-filter.util';
import { buildTwentyCallRecording } from 'src/logic-functions/utils/build-twenty-call-recording.util';
import { buildTwentyTranscript } from 'src/logic-functions/utils/build-twenty-transcript.util';
import { computeTwentyCallId } from 'src/logic-functions/utils/compute-twenty-call-id.util';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';
import { getTwentyCallSpeakerNames } from 'src/logic-functions/utils/get-twenty-call-speaker-names.util';

export type AircallCallInsightsOutcome =
  'TRANSCRIPT_SAVED' | 'SUMMARY_SAVED' | 'SKIPPED_DELETED';

export class AircallCallInsightsService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly childRecordsService = new AircallCallChildRecordsService();
  private readonly applicationId = getApplicationIdOrThrow();
  private readonly registrationService: AircallWebhookRegistrationService;

  constructor(connectedAccountId: string) {
    this.registrationService = new AircallWebhookRegistrationService(
      connectedAccountId,
    );
  }

  async saveTranscriptOrThrow(
    aircallCallId: string,
  ): Promise<AircallCallInsightsOutcome> {
    const call = await this.findCallOrThrow(computeTwentyCallId(aircallCallId));

    if (isDefined(call.deletedAt)) {
      return 'SKIPPED_DELETED';
    }

    const aircallApiService =
      await this.registrationService.getAircallApiServiceOrThrow();
    const transcript = buildTwentyTranscript({
      utterances:
        await aircallApiService.getCallUtterancesOrThrow(aircallCallId),
      ...getTwentyCallSpeakerNames(call),
    });

    await this.updateRecordingOrThrow({
      aircallCallId,
      call,
      data: { transcript },
    });

    return 'TRANSCRIPT_SAVED';
  }

  async saveSummaryOrThrow(
    aircallCallId: string,
  ): Promise<AircallCallInsightsOutcome> {
    const call = await this.findCallOrThrow(computeTwentyCallId(aircallCallId));

    if (isDefined(call.deletedAt)) {
      return 'SKIPPED_DELETED';
    }

    const aircallApiService =
      await this.registrationService.getAircallApiServiceOrThrow();
    const markdown =
      await aircallApiService.getCallSummaryOrThrow(aircallCallId);

    await this.updateRecordingOrThrow({
      aircallCallId,
      call,
      data: { summary: { blocknote: null, markdown } },
    });

    return 'SUMMARY_SAVED';
  }

  private async updateRecordingOrThrow({
    aircallCallId,
    call,
    data,
  }: {
    aircallCallId: string;
    call: TwentyCallWithParticipants;
    data: TwentyCallInsights;
  }): Promise<void> {
    const recording = buildTwentyCallRecording({
      aircallCallId,
      callId: call.id,
      applicationId: this.applicationId,
      title: call.title ?? '',
      startedAt: call.startedAt ?? null,
      endedAt: call.endedAt ?? null,
    });

    await this.childRecordsService.createMissingRecordingOrThrow(recording);
    // Updated by filter, which skips a recording that someone deleted
    await this.coreApiClient.mutation({
      updateCallRecordings: {
        __args: { filter: { id: { eq: recording.id } }, data },
        id: true,
      },
    });
  }

  private async findCallOrThrow(
    id: string,
  ): Promise<TwentyCallWithParticipants> {
    const { calls } = await this.coreApiClient.query({
      calls: {
        __args: { filter: buildRecordsWithDeletedFilter([{ id }]), first: 1 },
        edges: {
          node: {
            id: true,
            title: true,
            deletedAt: true,
            direction: true,
            startedAt: true,
            endedAt: true,
            callParticipants: {
              edges: {
                node: {
                  role: true,
                  displayName: true,
                  person: { name: { firstName: true, lastName: true } },
                },
              },
            },
          },
        },
      },
    });

    if (!isDefined(calls)) {
      throw new AircallCallSyncError({
        message: 'Calls query returned no connection',
      });
    }

    const call = calls.edges[0]?.node;

    // The call can still be waiting for its own retry, so this event has to come back too
    if (!isDefined(call)) {
      throw new AircallCallSyncError({
        message: `Call ${id} is not in Twenty yet`,
      });
    }

    return call;
  }
}
