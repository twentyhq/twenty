import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallChildRecordsService } from 'src/logic-functions/services/aircall-call-child-records.service';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { AircallApiError } from 'src/logic-functions/types/aircall-api-error';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type TwentyCallInsights } from 'src/logic-functions/types/twenty-call-insights.type';
import { type TwentyCallWithParticipants } from 'src/logic-functions/types/twenty-call-with-participants.type';
import { buildRecordsWithDeletedFilter } from 'src/logic-functions/utils/build-records-with-deleted-filter.util';
import { buildTwentyCallRecording } from 'src/logic-functions/utils/build-twenty-call-recording.util';
import { buildTwentyTranscript } from 'src/logic-functions/utils/build-twenty-transcript.util';
import { computeTwentyCallId } from 'src/logic-functions/utils/compute-twenty-call-id.util';
import { computeTwentyCallRecordingId } from 'src/logic-functions/utils/compute-twenty-call-recording-id.util';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';
import { getTwentyCallSpeakerNames } from 'src/logic-functions/utils/get-twenty-call-speaker-names.util';

export type AircallCallInsightsOutcome =
  | 'TRANSCRIPT_SAVED'
  | 'SUMMARY_SAVED'
  | 'SKIPPED_DELETED';

type TwentyCallRecordingInsightsNode = {
  deletedAt?: string | null;
  transcript?: unknown;
  summary?: { markdown?: string | null } | null;
};

export class AircallCallInsightsService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly childRecordsService = new AircallCallChildRecordsService();
  private readonly applicationId = getApplicationIdOrThrow();
  private readonly registrationService: AircallWebhookRegistrationService;
  private isRefusedByAircall = false;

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

  // Only adds, so a repeated import keeps a transcript or summary changed in Twenty
  async saveMissingInsightsOrThrow(aircallCallId: string): Promise<void> {
    if (this.isRefusedByAircall) {
      return;
    }

    const recording = await this.findRecordingOrThrow(
      computeTwentyCallRecordingId(aircallCallId),
    );

    if (isDefined(recording?.deletedAt)) {
      return;
    }

    const aircallApiService =
      await this.registrationService.getAircallApiServiceOrThrow();
    const [utterances, markdown] = await Promise.all([
      isDefined(recording?.transcript)
        ? null
        : aircallApiService
            .getCallUtterancesOrThrow(aircallCallId)
            .catch((error: unknown) => this.handleUnavailableOrThrow(error)),
      isNonEmptyString(recording?.summary?.markdown)
        ? null
        : aircallApiService
            .getCallSummaryOrThrow(aircallCallId)
            .catch((error: unknown) => this.handleUnavailableOrThrow(error)),
    ]);
    const hasNewTranscript = isNonEmptyArray(utterances);

    if (!hasNewTranscript && !isDefined(markdown)) {
      return;
    }

    const call = await this.findCallOrThrow(computeTwentyCallId(aircallCallId));

    await this.updateRecordingOrThrow({
      aircallCallId,
      call,
      data: {
        ...(hasNewTranscript && {
          transcript: buildTwentyTranscript({
            utterances,
            ...getTwentyCallSpeakerNames(call),
          }),
        }),
        ...(isDefined(markdown) && { summary: { blocknote: null, markdown } }),
      },
    });
  }

  private handleUnavailableOrThrow(error: unknown): null {
    if (!(error instanceof AircallApiError)) {
      throw error;
    }

    // Aircall forbids this to a whole company without its AI Assist add-on, so asking for the next call is pointless
    if (error.status === 403) {
      this.isRefusedByAircall = true;

      return null;
    }

    if (error.status === 404) {
      return null;
    }

    throw error;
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

  private async findRecordingOrThrow(
    id: string,
  ): Promise<TwentyCallRecordingInsightsNode | undefined> {
    const { callRecordings } = await this.coreApiClient.query({
      callRecordings: {
        __args: { filter: buildRecordsWithDeletedFilter([{ id }]), first: 1 },
        edges: {
          node: {
            deletedAt: true,
            transcript: true,
            summary: { markdown: true },
          },
        },
      },
    });

    if (!isDefined(callRecordings)) {
      throw new AircallCallSyncError({
        message: 'Call recordings query returned no connection',
      });
    }

    return callRecordings.edges[0]?.node;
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
