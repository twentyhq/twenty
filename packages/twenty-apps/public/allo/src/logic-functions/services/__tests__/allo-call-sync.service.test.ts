import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  mutation: vi.fn(),
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class CoreApiClient {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { AlloCallSyncService } =
  await import('src/logic-functions/services/allo-call-sync.service');

const CALL: AlloCallCompletedEvent = {
  id: 'cll_1',
  startDate: '2026-12-09T09:00:00.000Z',
  type: 'OUTBOUND',
  result: 'ANSWERED',
  fromNumber: '+33112345678',
  fromName: 'Acme',
  toNumber: '+33 6 12 34 56 78',
  toName: 'Marie Dupont',
  lengthInMinutes: 2,
  userEmail: 'John@Acme.com',
};

const CALL_ID = computeAlloRecordId('call:cll_1');
const FROM_PARTICIPANT_ID = computeAlloRecordId('call-participant:cll_1:FROM');
const TO_PARTICIPANT_ID = computeAlloRecordId('call-participant:cll_1:TO');
const MARIE_TARGET_ID = computeAlloRecordId('call-target:cll_1:person-marie');

const buildPerson = ({
  id,
  callingCode,
  number,
  additionalPhones = [],
}: {
  id: string;
  callingCode: string;
  number: string;
  additionalPhones?: { callingCode: string; number: string }[];
}) => ({
  id,
  phones: {
    primaryPhoneCallingCode: callingCode,
    primaryPhoneNumber: number,
    additionalPhones,
  },
});

// Same local number as Marie under another calling code, so they pass the coarse filter only
const buildOtherCountryPeople = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    buildPerson({
      id: `other-country-${index}`,
      callingCode: '+1',
      number: '612345678',
    }),
  );

const MARIE = buildPerson({
  id: 'person-marie',
  callingCode: '+33',
  number: '612345678',
});

const twenty = { fake: createFakeTwenty() };

const resetFakeTwenty = ({
  people = [MARIE],
}: { people?: ReturnType<typeof buildPerson>[] } = {}) => {
  twenty.fake = createFakeTwenty();
  twenty.fake.seed({ collection: 'people', records: people });
  twenty.fake.seed({
    collection: 'workspaceMembers',
    records: [{ id: 'member-john', userEmail: 'john@acme.com' }],
  });
  mocks.query.mockImplementation(twenty.fake.query);
  mocks.mutation.mockImplementation(twenty.fake.mutation);
};

const syncCall = (call: AlloCallCompletedEvent = CALL) =>
  new AlloCallSyncService().syncCallOrThrow(call);

describe('AlloCallSyncService', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('APPLICATION_ID', 'application-1');
    resetFakeTwenty();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should write the call and both sides, matched to the person and the teammate, and file it on the person', async () => {
    await expect(syncCall()).resolves.toEqual({
      outcome: 'CREATED',
      createdParticipantCount: 2,
      createdTargetCount: 1,
    });
    expect(twenty.fake.list('calls')).toEqual([
      {
        id: CALL_ID,
        title: 'Call with Marie Dupont',
        direction: 'OUTBOUND',
        status: 'ANSWERED',
        startedAt: '2026-12-09T09:00:00.000Z',
        answeredAt: null,
        endedAt: '2026-12-09T09:02:00.000Z',
        externalId: 'cll_1',
        applicationId: 'application-1',
      },
    ]);
    expect(twenty.fake.list('callParticipants')).toEqual([
      {
        id: FROM_PARTICIPANT_ID,
        callId: CALL_ID,
        role: 'FROM',
        handle: '+33112345678',
        displayName: 'Acme',
        personId: null,
        workspaceMemberId: 'member-john',
      },
      {
        id: TO_PARTICIPANT_ID,
        callId: CALL_ID,
        role: 'TO',
        handle: '+33612345678',
        displayName: 'Marie Dupont',
        personId: 'person-marie',
        workspaceMemberId: null,
      },
    ]);
    expect(twenty.fake.list('callTargets')).toEqual([
      {
        id: MARIE_TARGET_ID,
        callId: CALL_ID,
        targetPersonId: 'person-marie',
        isAutomaticallyAssigned: true,
        isManuallyAssigned: false,
      },
    ]);
  });

  it('should update the call and add nothing when Allo delivers it again', async () => {
    await syncCall();

    await expect(
      syncCall({ ...CALL, toName: 'Marie Martin' }),
    ).resolves.toEqual({
      outcome: 'UPDATED',
      createdParticipantCount: 0,
      createdTargetCount: 0,
    });
    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({ title: 'Call with Marie Martin' }),
    ]);
    expect(twenty.fake.list('callParticipants')).toHaveLength(2);
    expect(twenty.fake.list('callTargets')).toHaveLength(1);
  });

  it('should leave a call in the trash alone', async () => {
    twenty.fake.seed({
      collection: 'calls',
      records: [{ id: CALL_ID, title: 'Kept', deletedAt: '2026-12-09' }],
    });

    await expect(syncCall()).resolves.toEqual({
      outcome: 'SKIPPED_DELETED',
      createdParticipantCount: 0,
      createdTargetCount: 0,
    });
    expect(twenty.fake.list('calls')).toEqual([
      { id: CALL_ID, title: 'Kept', deletedAt: '2026-12-09' },
    ]);
    expect(twenty.fake.list('callParticipants')).toEqual([]);
    expect(twenty.fake.list('callTargets')).toEqual([]);
  });

  it('should not file the call again on a person the user unlinked', async () => {
    twenty.fake.seed({
      collection: 'callTargets',
      records: [
        {
          id: 'manual-target',
          callId: CALL_ID,
          targetPersonId: 'person-marie',
          deletedAt: '2026-12-09',
        },
      ],
    });

    await expect(syncCall()).resolves.toMatchObject({ createdTargetCount: 0 });
    expect(twenty.fake.list('callTargets')).toEqual([
      expect.objectContaining({ id: 'manual-target' }),
    ]);
  });

  it('should file the call once on a person the user already linked', async () => {
    twenty.fake.seed({
      collection: 'callTargets',
      records: [
        {
          id: 'manual-target',
          callId: CALL_ID,
          targetPersonId: 'person-marie',
        },
      ],
    });

    await expect(syncCall()).resolves.toMatchObject({ createdTargetCount: 0 });
    expect(twenty.fake.list('callTargets')).toHaveLength(1);
  });

  it('should accept targets another delivery created at the same moment', async () => {
    twenty.fake.runBeforeNextMutation({
      mutationName: 'createCallTargets',
      run: () =>
        twenty.fake.seed({
          collection: 'callTargets',
          records: [
            {
              id: MARIE_TARGET_ID,
              callId: CALL_ID,
              targetPersonId: 'person-marie',
            },
          ],
        }),
    });

    await expect(syncCall()).resolves.toMatchObject({ createdTargetCount: 0 });
  });

  it('should rethrow when targets are still missing after a failed create', async () => {
    twenty.fake.runBeforeNextMutation({
      mutationName: 'createCallTargets',
      run: () => {
        throw new Error('server down');
      },
    });

    await expect(syncCall()).rejects.toThrow('server down');
  });

  it('should file the call on every person with the number', async () => {
    resetFakeTwenty({
      people: [MARIE, { ...MARIE, id: 'person-marie-duplicate' }],
    });

    await expect(syncCall()).resolves.toMatchObject({ createdTargetCount: 2 });
    expect(
      twenty.fake
        .list('callTargets')
        .map(({ targetPersonId }) => targetPersonId),
    ).toEqual(['person-marie', 'person-marie-duplicate']);
  });

  it('should not bring back a participant the user deleted', async () => {
    twenty.fake.seed({
      collection: 'callParticipants',
      records: [{ id: FROM_PARTICIPANT_ID, deletedAt: '2026-12-09' }],
    });

    await expect(syncCall()).resolves.toMatchObject({
      createdParticipantCount: 1,
    });
    expect(twenty.fake.list('callParticipants')).toEqual([
      { id: FROM_PARTICIPANT_ID, deletedAt: '2026-12-09' },
      expect.objectContaining({ id: TO_PARTICIPANT_ID }),
    ]);
  });

  it('should update the call another delivery created at the same moment', async () => {
    twenty.fake.runBeforeNextMutation({
      mutationName: 'createCall',
      run: () =>
        twenty.fake.seed({
          collection: 'calls',
          records: [{ id: CALL_ID, title: 'From the other delivery' }],
        }),
    });

    await expect(syncCall()).resolves.toMatchObject({ outcome: 'UPDATED' });
    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({ title: 'Call with Marie Dupont' }),
    ]);
  });

  it('should accept participants another delivery created at the same moment', async () => {
    twenty.fake.runBeforeNextMutation({
      mutationName: 'createCallParticipants',
      run: () =>
        twenty.fake.seed({
          collection: 'callParticipants',
          records: [{ id: FROM_PARTICIPANT_ID }, { id: TO_PARTICIPANT_ID }],
        }),
    });

    await expect(syncCall()).resolves.toMatchObject({
      outcome: 'CREATED',
      createdParticipantCount: 0,
    });
  });

  it('should rethrow when participants are still missing after a failed create', async () => {
    twenty.fake.runBeforeNextMutation({
      mutationName: 'createCallParticipants',
      run: () => {
        throw new Error('server down');
      },
    });

    await expect(syncCall()).rejects.toThrow('server down');
  });

  it('should rethrow when the create failed for another reason', async () => {
    twenty.fake.runBeforeNextMutation({
      mutationName: 'createCall',
      run: () => {
        throw new Error('server down');
      },
    });

    await expect(syncCall()).rejects.toThrow('server down');
  });

  it('should refuse to run without the application id', () => {
    vi.stubEnv('APPLICATION_ID', '');

    expect(() => new AlloCallSyncService()).toThrow('APPLICATION_ID');
  });

  it.each([
    {
      name: 'a calling code and number that add up to the phone number',
      person: MARIE,
      isMatched: true,
    },
    {
      name: 'the same digits under another calling code',
      person: buildPerson({
        id: 'person-marie',
        callingCode: '+1',
        number: '612345678',
      }),
      isMatched: false,
    },
    {
      name: 'an additional phone',
      person: buildPerson({
        id: 'person-marie',
        callingCode: '+44',
        number: '7700900000',
        additionalPhones: [{ callingCode: '+33', number: '612345678' }],
      }),
      isMatched: true,
    },
  ])('should match a person by $name', async ({ person, isMatched }) => {
    resetFakeTwenty({ people: [person] });

    await syncCall();

    expect(
      twenty.fake.list('callParticipants').map(({ personId }) => personId),
    ).toEqual([null, isMatched ? 'person-marie' : null]);
  });

  it('should follow the cursor to a person past the first page', async () => {
    resetFakeTwenty({
      people: [...buildOtherCountryPeople(200), MARIE],
    });

    await syncCall();

    expect(twenty.fake.list('callParticipants')).toContainEqual(
      expect.objectContaining({ personId: 'person-marie' }),
    );
  });

  it('should stop looking for people after two pages', async () => {
    resetFakeTwenty({
      people: [...buildOtherCountryPeople(400), MARIE],
    });

    await syncCall();

    expect(
      twenty.fake.list('callParticipants').map(({ personId }) => personId),
    ).toEqual([null, null]);
  });

  it('should match a person whose calling code has three digits', async () => {
    resetFakeTwenty({
      people: [
        buildPerson({
          id: 'person-aoife',
          callingCode: '+353',
          number: '861234567',
        }),
      ],
    });

    await syncCall({ ...CALL, toNumber: '+353 86 123 4567' });

    expect(twenty.fake.list('callParticipants')).toContainEqual(
      expect.objectContaining({ role: 'TO', personId: 'person-aoife' }),
    );
  });

  it('should link the first person found when several share the number', async () => {
    resetFakeTwenty({
      people: [MARIE, { ...MARIE, id: 'person-marie-duplicate' }],
    });

    await syncCall();

    expect(twenty.fake.list('callParticipants')).toContainEqual(
      expect.objectContaining({ role: 'TO', personId: 'person-marie' }),
    );
  });

  it('should not look people up for a hidden number', async () => {
    await syncCall({ ...CALL, toNumber: 'anonymous' });

    expect(mocks.query).not.toHaveBeenCalledWith(
      expect.objectContaining({ people: expect.anything() }),
    );
  });

  it('should match the teammate on an email Allo sent with surrounding spaces', async () => {
    await syncCall({ ...CALL, userEmail: '  John@Acme.com ' });

    expect(twenty.fake.list('callParticipants')).toContainEqual(
      expect.objectContaining({
        role: 'FROM',
        workspaceMemberId: 'member-john',
      }),
    );
  });

  it('should match the teammate only on the exact email', async () => {
    twenty.fake.seed({
      collection: 'workspaceMembers',
      records: [{ id: 'member-lookalike', userEmail: 'johnXdoe@acme.com' }],
    });

    await syncCall({ ...CALL, userEmail: 'john_doe@acme.com' });

    expect(twenty.fake.list('callParticipants')).toContainEqual(
      expect.objectContaining({ role: 'FROM', workspaceMemberId: null }),
    );
  });
});
