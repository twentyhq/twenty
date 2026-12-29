import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallLinkPastCallHandler } from 'src/logic-functions/aircall-link-past-call';
import { aircallLinkPastCallsHandler } from 'src/logic-functions/handlers/aircall-link-past-calls-handler';
import { fakeCoreApi } from 'src/logic-functions/services/__tests__/fake-core-api-client';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AircallCallSyncService } from 'src/logic-functions/services/aircall-call-sync.service';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type AircallPastCallLinkJob } from 'src/logic-functions/types/aircall-past-call-link-job.type';
import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';
import { computeTwentyCallId } from 'src/logic-functions/utils/compute-twenty-call-id.util';
import { computeTwentyCallRecordingId } from 'src/logic-functions/utils/compute-twenty-call-recording-id.util';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

vi.mock('twenty-client-sdk/core', async () => {
  const { fakeCoreApi: fakeApi } =
    await import('src/logic-functions/services/__tests__/fake-core-api-client');

  return fakeApi.module;
});

const CALL: AircallCall = {
  id: '812',
  direction: 'INBOUND',
  startedAt: '2026-12-24T10:00:00.000Z',
  answeredAt: '2026-12-24T10:00:05.000Z',
  endedAt: '2026-12-24T10:01:00.000Z',
  hasVoicemail: false,
  hasRecording: true,
  externalNumber: '+1 814-564-3543',
  externalName: null,
  externalFirstName: null,
  externalLastName: null,
  lineNumber: '+1 415-429-0263',
  lineName: 'Main line',
  teammateName: 'John Doe',
  teammateEmail: null,
};
const JANE = {
  id: 'person-jane',
  name: { firstName: 'Jane', lastName: 'Smith' },
  companyId: 'company-acme',
  phones: { primaryPhoneNumber: '8145643543', primaryPhoneCallingCode: '+1' },
};
const CALL_ID = computeTwentyCallId('812');
const CALLER_ID = computeAircallRecordId('call-participant:812:external');
const JANE_JOB = { callParticipantId: CALLER_ID, personId: JANE.id };

const saveCall = (call: Partial<AircallCall> = {}) =>
  new AircallCallSyncService().saveCallOrThrow({
    call: { ...CALL, ...call },
    shouldUpdateExistingCall: true,
    canCreatePerson: false,
  });

const renameCall = (title: string) =>
  fakeCoreApi.calls.set(CALL_ID, {
    id: CALL_ID,
    ...fakeCoreApi.calls.get(CALL_ID),
    title,
  });

const savePeople = (...people: (typeof JANE)[]) => {
  fakeCoreApi.people.push(...people);

  return aircallLinkPastCallsHandler({
    events: people.map((person) => ({ properties: { after: person } })),
  });
};

const getQueuedJobs = () =>
  fakeLogicFunctionSdk.jobs
    .map(({ payload }) => payload)
    .filter(
      (payload): payload is AircallPastCallLinkJob =>
        'callParticipantId' in payload,
    );

const runQueuedJobs = async () => {
  for (const job of getQueuedJobs()) {
    await aircallLinkPastCallHandler(job);
  }
};

const getTitle = () => fakeCoreApi.calls.get(CALL_ID)?.title;

describe('linking past Aircall calls to a saved person', () => {
  beforeEach(() => {
    fakeCoreApi.reset();
    fakeLogicFunctionSdk.reset();
    vi.stubEnv('APPLICATION_ID', 'aircall-application');
  });

  it.each(['INBOUND', 'OUTBOUND'] as const)(
    'should link and name an earlier %s call and its recording',
    async (direction) => {
      await saveCall({ direction });
      fakeCoreApi.opportunities.push({
        id: 'opportunity-1',
        pointOfContactId: JANE.id,
      });

      expect(getTitle()).toBe('Call with +1 814-564-3543');

      await savePeople(JANE);
      await runQueuedJobs();

      expect(getQueuedJobs()).toEqual([JANE_JOB]);
      expect(fakeCoreApi.callParticipants.get(CALLER_ID)?.personId).toBe(
        JANE.id,
      );
      expect(getTitle()).toBe('Call with Jane Smith');
      expect(
        fakeCoreApi.callRecordings.get(computeTwentyCallRecordingId('812'))
          ?.title,
      ).toBe('Call with Jane Smith');
      expect([...fakeCoreApi.callTargets.values()]).toEqual([
        expect.objectContaining({ targetPersonId: JANE.id }),
        expect.objectContaining({ targetCompanyId: 'company-acme' }),
        expect.objectContaining({ targetOpportunityId: 'opportunity-1' }),
      ]);
    },
  );

  it.each(['Renewal with Jane', 'Call with +1 814-564-3543 about pricing'])(
    'should link the call but keep the edited title "%s"',
    async (title) => {
      await saveCall();
      renameCall(title);

      await savePeople(JANE);
      await runQueuedJobs();

      expect(fakeCoreApi.callParticipants.get(CALLER_ID)?.personId).toBe(
        JANE.id,
      );
      expect(getTitle()).toBe(title);
    },
  );

  it("should not take the team's own Aircall line for a caller", async () => {
    await saveCall();

    await savePeople({
      ...JANE,
      phones: {
        primaryPhoneNumber: '4154290263',
        primaryPhoneCallingCode: '+1',
      },
    });

    expect(getQueuedJobs()).toEqual([]);
  });

  it('should leave calls of other apps, deleted calls and linked callers alone', async () => {
    await saveCall({ id: '1' });
    fakeCoreApi.calls.set(computeTwentyCallId('1'), {
      ...fakeCoreApi.calls.get(computeTwentyCallId('1')),
      id: computeTwentyCallId('1'),
      ...{ applicationId: 'other-application' },
    });
    await saveCall({ id: '2' });
    fakeCoreApi.calls.set(computeTwentyCallId('2'), {
      ...fakeCoreApi.calls.get(computeTwentyCallId('2')),
      id: computeTwentyCallId('2'),
      deletedAt: '2026-12-24T11:00:00.000Z',
    });
    fakeCoreApi.people.push({ ...JANE, id: 'person-bob' });
    await saveCall({ id: '3' });

    await expect(savePeople(JANE)).resolves.toEqual({ queuedCallCount: 0 });
  });

  it('should not file the call on a person who lost it to someone with the same number', async () => {
    await saveCall();
    fakeCoreApi.people.push(JANE, { ...JANE, id: 'person-bob' });
    await aircallLinkPastCallHandler({ ...JANE_JOB, personId: 'person-bob' });
    const targets = [...fakeCoreApi.callTargets.values()];

    await expect(aircallLinkPastCallHandler(JANE_JOB)).resolves.toEqual({
      outcome: 'SKIPPED',
    });

    expect([...fakeCoreApi.callTargets.values()]).toEqual(targets);
  });

  it('should finish a call on retry when it failed after the caller was linked', async () => {
    await saveCall();
    fakeCoreApi.people.push(JANE);
    await aircallLinkPastCallHandler(JANE_JOB);
    fakeCoreApi.callTargets.clear();
    renameCall('Call with +1 814-564-3543');

    await expect(aircallLinkPastCallHandler(JANE_JOB)).resolves.toEqual({
      outcome: 'LINKED',
    });

    expect(fakeCoreApi.callTargets.size).toBe(2);
    expect(getTitle()).toBe('Call with Jane Smith');
  });

  it('should queue every call when they fill more than one page', async () => {
    for (let id = 1; id <= 201; id++) {
      await saveCall({ id: String(id) });
    }

    await expect(savePeople(JANE)).resolves.toEqual({ queuedCallCount: 201 });
    expect(
      new Set(getQueuedJobs().map((job) => job.callParticipantId)).size,
    ).toBe(201);
  });

  it('should ask for a retry when Twenty fails', async () => {
    fakeCoreApi.failures.push(new Error('Twenty is down'));
    await expect(savePeople(JANE)).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );

    fakeCoreApi.failures.push(new Error('Twenty is down'));
    await expect(aircallLinkPastCallHandler(JANE_JOB)).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });
});
