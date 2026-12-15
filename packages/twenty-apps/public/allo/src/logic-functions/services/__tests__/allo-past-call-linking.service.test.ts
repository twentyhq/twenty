import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
}: {
  id: string;
  role?: 'FROM' | 'TO';
  handle?: string;
  personId?: string | null;
  call?: { applicationId: string; direction: string } | null;
}) => ({
  id,
  callId: `call-of-${id}`,
  role,
  handle,
  personId,
  workspaceMemberId: null,
  call,
});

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

  it('should leave the caller unlinked when filing the call fails, so a retry links it', async () => {
    resetFakeTwenty([buildParticipant({ id: 'inbound-caller' })]);
    twenty.fake.runBeforeNextMutation({
      mutationName: 'createCallTargets',
      run: () => {
        throw new Error('server down');
      },
    });

    await expect(linkPastCalls()).rejects.toThrow('server down');
    expect(linkedPersonIdById()).toEqual({ 'inbound-caller': null });

    await expect(linkPastCalls()).resolves.toEqual({
      linkedParticipantCount: 1,
      createdTargetCount: 2,
    });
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
