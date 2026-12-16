import { isNonEmptyString } from '@sniptt/guards';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ALLO_LINK_PAST_CALLS_RETRY_LIMIT } from 'src/constants/allo-link-past-calls-retry-limit.constant';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { type LinkablePerson } from 'src/logic-functions/services/allo-past-call-linking.service';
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

const { AlloPastCallLinkingService } =
  await import('src/logic-functions/services/allo-past-call-linking.service');

const MARIE_HANDLE = '+33612345678';

const MARIE: LinkablePerson = {
  id: 'person-marie',
  phones: {
    primaryPhoneCallingCode: '+33',
    primaryPhoneNumber: '6 12 34 56 78',
    additionalPhones: [],
  },
};

const ALLO_INBOUND_CALL = {
  applicationId: 'application-1',
  direction: 'INBOUND',
};

const buildParticipant = ({
  id,
  role = 'FROM',
  handle = MARIE_HANDLE,
  personId = null,
  call = ALLO_INBOUND_CALL,
  updatedAt = '2026-01-01T00:00:00.000Z',
}: {
  id: string;
  role?: 'FROM' | 'TO';
  handle?: string;
  personId?: string | null;
  call?: { applicationId: string; direction: string } | null;
  updatedAt?: string;
}) => ({
  id,
  callId: `call-of-${id}`,
  role,
  handle,
  personId,
  workspaceMemberId: null,
  call,
  updatedAt,
});

const buildNumberedHandle = (index: number) =>
  `+336${String(index).padStart(8, '0')}`;

const buildNumberedPeople = (count: number): LinkablePerson[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `person-${String(index).padStart(3, '0')}`,
    phones: {
      primaryPhoneCallingCode: '+33',
      primaryPhoneNumber: buildNumberedHandle(index).slice(3),
      additionalPhones: [],
    },
  }));

const twenty = { fake: createFakeTwenty() };

const resetFakeTwenty = (
  participants: ReturnType<typeof buildParticipant>[],
) => {
  twenty.fake = createFakeTwenty();
  twenty.fake.seed({
    collection: 'people',
    records: [{ ...MARIE, companyId: 'company-acme' }],
  });
  twenty.fake.seed({ collection: 'callParticipants', records: participants });
  mocks.query.mockImplementation(twenty.fake.query);
  mocks.mutation.mockImplementation(twenty.fake.mutation);
};

const linkPastCalls = (people: LinkablePerson[] = [MARIE]) =>
  new AlloPastCallLinkingService().linkPastCallsOrThrow(people);

const linkedPersonIdById = () =>
  Object.fromEntries(
    twenty.fake
      .list('callParticipants')
      .map((participant) => [participant.id, participant.personId]),
  );

describe('AlloPastCallLinkingService', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('APPLICATION_ID', 'application-1');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should link the caller of past inbound and outbound calls and file the calls on the person', async () => {
    resetFakeTwenty([
      buildParticipant({ id: 'inbound-caller' }),
      buildParticipant({
        id: 'outbound-callee',
        role: 'TO',
        call: { applicationId: 'application-1', direction: 'OUTBOUND' },
      }),
    ]);

    await expect(linkPastCalls()).resolves.toEqual({
      linkedParticipantCount: 2,
      createdTargetCount: 4,
    });
    expect(linkedPersonIdById()).toEqual({
      'inbound-caller': 'person-marie',
      'outbound-callee': 'person-marie',
    });
    expect(
      twenty.fake
        .list('callTargets')
        .map(({ callId, targetPersonId, targetCompanyId }) => ({
          callId,
          targetPersonId,
          targetCompanyId,
        })),
    ).toEqual([
      {
        callId: 'call-of-inbound-caller',
        targetPersonId: 'person-marie',
        targetCompanyId: null,
      },
      {
        callId: 'call-of-inbound-caller',
        targetPersonId: null,
        targetCompanyId: 'company-acme',
      },
      {
        callId: 'call-of-outbound-callee',
        targetPersonId: 'person-marie',
        targetCompanyId: null,
      },
      {
        callId: 'call-of-outbound-callee',
        targetPersonId: null,
        targetCompanyId: 'company-acme',
      },
    ]);
  });

  it('should match a number saved among the additional phones', async () => {
    resetFakeTwenty([buildParticipant({ id: 'inbound-caller' })]);

    await linkPastCalls([
      {
        ...MARIE,
        phones: {
          primaryPhoneCallingCode: '+44',
          primaryPhoneNumber: '7700900000',
          additionalPhones: [{ callingCode: '+33', number: '612345678' }],
        },
      },
    ]);

    expect(linkedPersonIdById()).toEqual({ 'inbound-caller': 'person-marie' });
  });

  it('should leave the teammate side, other people and other apps alone', async () => {
    resetFakeTwenty([
      buildParticipant({ id: 'teammate', role: 'TO' }),
      buildParticipant({ id: 'linked-to-paul', personId: 'person-paul' }),
      buildParticipant({
        id: 'other-app',
        call: { applicationId: 'application-2', direction: 'INBOUND' },
      }),
      buildParticipant({ id: 'other-number', handle: '+33700000000' }),
    ]);

    await expect(linkPastCalls()).resolves.toEqual({
      linkedParticipantCount: 0,
      createdTargetCount: 0,
    });
    expect(linkedPersonIdById()).toEqual({
      teammate: null,
      'linked-to-paul': 'person-paul',
      'other-app': null,
      'other-number': null,
    });
    expect(twenty.fake.list('callTargets')).toEqual([]);
  });

  it('should not link a call in the trash, which Twenty reads as no call', async () => {
    resetFakeTwenty([buildParticipant({ id: 'trashed-call', call: null })]);

    await linkPastCalls();

    expect(linkedPersonIdById()).toEqual({ 'trashed-call': null });
  });

  it('should not bring back a call target the user deleted', async () => {
    resetFakeTwenty([buildParticipant({ id: 'inbound-caller' })]);
    twenty.fake.seed({
      collection: 'callTargets',
      records: [
        {
          id: computeAlloRecordId(
            'call-target:call-of-inbound-caller:person-marie::',
          ),
          deletedAt: '2026-12-10T09:00:00.000Z',
        },
      ],
    });

    await expect(linkPastCalls()).resolves.toEqual({
      linkedParticipantCount: 1,
      createdTargetCount: 1,
    });
  });

  it('should file the calls on retry when filing failed after the claim', async () => {
    resetFakeTwenty([buildParticipant({ id: 'inbound-caller' })]);
    twenty.fake.runBeforeNextMutation({
      mutationName: 'createCallTargets',
      run: () => {
        throw new Error('server down');
      },
    });

    await expect(linkPastCalls()).rejects.toThrow('server down');
    expect(linkedPersonIdById()).toEqual({ 'inbound-caller': 'person-marie' });

    await expect(linkPastCalls()).resolves.toEqual({
      linkedParticipantCount: 0,
      createdTargetCount: 2,
    });
  });

  it('should file the calls on retry when the claim was saved but its answer was lost', async () => {
    resetFakeTwenty([buildParticipant({ id: 'inbound-caller' })]);
    mocks.mutation.mockImplementationOnce(async (request) => {
      await twenty.fake.mutation(request);

      throw new Error('socket hang up');
    });

    await expect(linkPastCalls()).rejects.toThrow('socket hang up');
    expect(twenty.fake.list('callTargets')).toEqual([]);

    await expect(linkPastCalls()).resolves.toEqual({
      linkedParticipantCount: 0,
      createdTargetCount: 2,
    });
  });

  it('should not file again the calls linked to the person long ago', async () => {
    resetFakeTwenty([
      buildParticipant({ id: 'linked-at-sync', personId: 'person-marie' }),
    ]);

    await expect(linkPastCalls()).resolves.toEqual({
      linkedParticipantCount: 0,
      createdTargetCount: 0,
    });
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('should resume the claim of the second person sharing a number in one batch', async () => {
    resetFakeTwenty([
      buildParticipant({
        id: 'claimed-for-namesake',
        personId: 'person-namesake',
        updatedAt: new Date().toISOString(),
      }),
    ]);
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: 'person-namesake' }],
    });

    await linkPastCalls([MARIE, { ...MARIE, id: 'person-namesake' }]);

    expect(
      twenty.fake
        .list('callTargets')
        .map(({ targetPersonId }) => targetPersonId),
    ).toContain('person-namesake');
  });

  it('should keep paging when another run claimed every caller on the first page', async () => {
    const BOB = {
      id: 'person-bob',
      phones: {
        primaryPhoneCallingCode: '+33',
        primaryPhoneNumber: '612345678',
        additionalPhones: [{ callingCode: '+33', number: '700000000' }],
      },
    };

    resetFakeTwenty([
      ...Array.from({ length: 200 }, (_, index) =>
        buildParticipant({ id: `shared-number-${index}` }),
      ),
      buildParticipant({ id: 'z-bob-only-number', handle: '+33700000000' }),
    ]);
    twenty.fake.runBeforeNextMutation({
      mutationName: 'updateCallParticipants',
      run: () =>
        twenty.fake.seed({
          collection: 'callParticipants',
          records: Array.from({ length: 200 }, (_, index) =>
            buildParticipant({
              id: `shared-number-${index}`,
              personId: 'person-alice',
            }),
          ),
        }),
    });

    await linkPastCalls([BOB]);

    expect(linkedPersonIdById()['z-bob-only-number']).toBe('person-bob');
    expect(linkedPersonIdById()['shared-number-0']).toBe('person-alice');
  });

  it('should file no call on a person whose job lost the caller to a concurrent job', async () => {
    resetFakeTwenty([buildParticipant({ id: 'inbound-caller' })]);
    twenty.fake.runBeforeNextMutation({
      mutationName: 'updateCallParticipants',
      run: () =>
        twenty.fake.seed({
          collection: 'callParticipants',
          records: [
            buildParticipant({ id: 'inbound-caller', personId: 'person-bob' }),
          ],
        }),
    });

    await expect(linkPastCalls()).resolves.toEqual({
      linkedParticipantCount: 0,
      createdTargetCount: 0,
    });
    expect(linkedPersonIdById()).toEqual({ 'inbound-caller': 'person-bob' });
    expect(twenty.fake.list('callTargets')).toEqual([]);
  });

  it('should link every past call past the first page', async () => {
    resetFakeTwenty(
      Array.from({ length: 250 }, (_, index) =>
        buildParticipant({ id: `inbound-caller-${index}` }),
      ),
    );

    await expect(linkPastCalls()).resolves.toMatchObject({
      linkedParticipantCount: 250,
    });
  });

  it('should link a full batch of people within a finite API allowance, resuming on retries', async () => {
    const people: LinkablePerson[] = Array.from(
      { length: 200 },
      (_, index) => ({
        id: `person-${index}`,
        phones: {
          primaryPhoneCallingCode: '+33',
          primaryPhoneNumber: `6${String(index).padStart(8, '0')}`,
          additionalPhones: [],
        },
      }),
    );

    resetFakeTwenty(
      people.map((person, index) =>
        buildParticipant({
          id: `inbound-caller-${index}`,
          handle: buildNumberedHandle(index),
        }),
      ),
    );
    twenty.fake.seed({ collection: 'people', records: people });

    let attemptCount = 0;
    let isLinked = false;

    while (!isLinked && attemptCount <= ALLO_LINK_PAST_CALLS_RETRY_LIMIT) {
      attemptCount += 1;
      twenty.fake.setApiAllowance(150);
      isLinked = await linkPastCalls(people).then(
        () => true,
        () => false,
      );
    }

    expect(isLinked).toBe(true);
    expect(attemptCount).toBe(2);
    expect(
      twenty.fake
        .list('callParticipants')
        .every((participant) => isNonEmptyString(participant.personId)),
    ).toBe(true);
    expect(twenty.fake.list('callTargets')).toHaveLength(200);
  });

  it('should claim once per person per page when people have several past calls', async () => {
    const people = buildNumberedPeople(100);

    // Ids sort calls of different people together, unlike their handles
    resetFakeTwenty(
      [0, 1, 2].flatMap((callIndex) =>
        people.map((person, personIndex) =>
          buildParticipant({
            id: `inbound-caller-${callIndex}-${String(personIndex).padStart(3, '0')}`,
            handle: buildNumberedHandle(personIndex),
          }),
        ),
      ),
    );
    twenty.fake.seed({ collection: 'people', records: people });
    twenty.fake.setApiAllowance(150);

    await expect(linkPastCalls(people)).resolves.toEqual({
      linkedParticipantCount: 300,
      createdTargetCount: 300,
    });
  });

  it("should file each person's calls only on that person's company and opportunities", async () => {
    const paul: LinkablePerson = {
      id: 'person-paul',
      phones: {
        primaryPhoneCallingCode: '+44',
        primaryPhoneNumber: '7700900000',
        additionalPhones: [],
      },
    };

    resetFakeTwenty([
      buildParticipant({ id: 'marie-caller' }),
      buildParticipant({ id: 'paul-caller', handle: '+447700900000' }),
    ]);
    twenty.fake.seed({
      collection: 'people',
      records: [{ ...paul, companyId: 'company-globex' }],
    });
    twenty.fake.seed({
      collection: 'opportunities',
      records: [
        { id: 'opportunity-marie', pointOfContactId: 'person-marie' },
        { id: 'opportunity-paul', pointOfContactId: 'person-paul' },
      ],
    });

    await linkPastCalls([MARIE, paul]);

    expect(
      twenty.fake
        .list('callTargets')
        .map(
          ({
            callId,
            targetPersonId,
            targetCompanyId,
            targetOpportunityId,
          }) => [
            callId,
            targetPersonId ?? targetCompanyId ?? targetOpportunityId,
          ],
        ),
    ).toEqual([
      ['call-of-marie-caller', 'person-marie'],
      ['call-of-marie-caller', 'company-acme'],
      ['call-of-marie-caller', 'opportunity-marie'],
      ['call-of-paul-caller', 'person-paul'],
      ['call-of-paul-caller', 'company-globex'],
      ['call-of-paul-caller', 'opportunity-paul'],
    ]);
  });

  it('should give a number two people share in one batch to the first', async () => {
    resetFakeTwenty([buildParticipant({ id: 'inbound-caller' })]);

    await linkPastCalls([MARIE, { ...MARIE, id: 'person-namesake' }]);

    expect(linkedPersonIdById()).toEqual({ 'inbound-caller': 'person-marie' });
  });

  it('should not query Twenty for people without a phone', async () => {
    resetFakeTwenty([]);

    await expect(
      linkPastCalls([
        {
          ...MARIE,
          phones: {
            primaryPhoneCallingCode: '+33',
            primaryPhoneNumber: '',
            additionalPhones: [],
          },
        },
      ]),
    ).resolves.toEqual({ linkedParticipantCount: 0, createdTargetCount: 0 });
    expect(mocks.query).not.toHaveBeenCalled();
  });
});
