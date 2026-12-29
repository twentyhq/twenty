import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';
import { isDefined } from 'twenty-sdk/utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ALLO_APPLICATION_VARIABLE_KEYS,
  ALLO_CONTACT_CREATION_POLICY,
} from 'src/constants/allo-application-variables.constant';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { type JsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import defaultFunctionRole from 'src/roles/default-function.role';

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
  hasRecording: false,
  recordingDownloadUrl: null,
  summary: null,
  transcriptions: [],
};

const UNNAMED_CALL: AlloCallCompletedEvent = { ...CALL, toName: null };

const INBOUND_CALL: AlloCallCompletedEvent = {
  ...CALL,
  type: 'INBOUND',
  fromNumber: '+33 6 12 34 56 78',
  fromName: 'Marie Dupont',
  toNumber: '+33112345678',
  toName: 'Acme',
};

const CALL_ID = computeAlloRecordId('call:cll_1');
const CREATED_PERSON_ID = computeAlloRecordId('person:33612345678');
const FROM_PARTICIPANT_ID = computeAlloRecordId('call-participant:cll_1:FROM');
const TO_PARTICIPANT_ID = computeAlloRecordId('call-participant:cll_1:TO');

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
}: { people?: Array<JsonRecord & { id: string }> } = {}) => {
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
  new AlloCallSyncService().syncCallOrThrow({ call, canCreatePerson: true });

const turnOffContactCreation = () =>
  vi.stubEnv(
    ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy,
    ALLO_CONTACT_CREATION_POLICY.none,
  );

describe('AlloCallSyncService', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('APPLICATION_ID', 'application-1');
    resetFakeTwenty();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should write the call and both sides, matched to the person and the teammate', async () => {
    await expect(syncCall()).resolves.toEqual({
      outcome: 'CREATED',
      createdParticipantCount: 2,
      createdTargetCount: 1,
      personName: null,
    });
    expect(twenty.fake.list('calls')).toEqual([
      {
        id: CALL_ID,
        title: 'Call with Marie Dupont',
        direction: 'OUTBOUND',
        status: 'ANSWERED',
        startedAt: '2026-12-09T09:00:00.000Z',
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
  });

  it('should update the call and add nothing when Allo delivers it again', async () => {
    await syncCall();

    await expect(
      syncCall({ ...CALL, toName: 'Marie Martin' }),
    ).resolves.toEqual({
      outcome: 'UPDATED',
      createdParticipantCount: 0,
      createdTargetCount: 0,
      personName: null,
    });
    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({ title: 'Call with Marie Martin' }),
    ]);
    expect(twenty.fake.list('callParticipants')).toHaveLength(2);
  });

  it('should name the call after the linked person', async () => {
    resetFakeTwenty({
      people: [{ ...MARIE, name: { firstName: 'Marie', lastName: 'Curie' } }],
    });

    await expect(syncCall(UNNAMED_CALL)).resolves.toMatchObject({
      personName: 'Marie Curie',
    });
    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({ title: 'Call with Marie Curie' }),
    ]);
  });

  it('should fall back on the number when the linked person has no name', async () => {
    resetFakeTwenty({
      people: [{ ...MARIE, name: { firstName: '', lastName: '' } }],
    });

    await syncCall(UNNAMED_CALL);

    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({ title: 'Call with +33 6 12 34 56 78' }),
    ]);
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
      personName: null,
    });
    expect(twenty.fake.list('calls')).toEqual([
      { id: CALL_ID, title: 'Kept', deletedAt: '2026-12-09' },
    ]);
    expect(twenty.fake.list('callParticipants')).toEqual([]);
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

    await expect(syncCall()).resolves.toEqual({
      outcome: 'CREATED',
      createdParticipantCount: 0,
      createdTargetCount: 1,
      personName: null,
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
    turnOffContactCreation();
    resetFakeTwenty({ people: [person] });

    await syncCall(UNNAMED_CALL);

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
    turnOffContactCreation();
    resetFakeTwenty({
      people: [...buildOtherCountryPeople(400), MARIE],
    });

    await syncCall(UNNAMED_CALL);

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

  describe('when no person has the number', () => {
    const NAMESAKE = {
      id: 'person-namesake',
      name: { firstName: 'Marie', lastName: 'Dupont' },
      phones: { primaryPhoneNumber: '' },
    };

    const getExternalPersonId = () =>
      twenty.fake
        .list('callParticipants')
        .find(({ workspaceMemberId }) => !isDefined(workspaceMemberId))
        ?.personId;

    it('should create a person named after the callee of an outbound call', async () => {
      resetFakeTwenty({ people: [] });

      await syncCall();

      expect(twenty.fake.list('people')).toEqual([
        {
          id: CREATED_PERSON_ID,
          name: { firstName: 'Marie', lastName: 'Dupont' },
          phones: { primaryPhoneNumber: '+33612345678' },
        },
      ]);
      expect(getExternalPersonId()).toBe(CREATED_PERSON_ID);
    });

    it('should not create a person for an inbound call', async () => {
      resetFakeTwenty({ people: [] });

      await syncCall(INBOUND_CALL);

      expect(twenty.fake.list('people')).toEqual([]);
      expect(getExternalPersonId()).toBeNull();
    });

    it('should create a person from the number alone when Allo sends no name', async () => {
      resetFakeTwenty({ people: [] });

      await syncCall(UNNAMED_CALL);

      expect(twenty.fake.list('people')).toEqual([
        {
          id: CREATED_PERSON_ID,
          phones: { primaryPhoneNumber: '+33612345678' },
        },
      ]);
      expect(getExternalPersonId()).toBe(CREATED_PERSON_ID);
    });

    it('should not save a name without letters on the person it creates', async () => {
      resetFakeTwenty({ people: [] });

      await syncCall({ ...CALL, toName: '+33 6 12 34 56 78' });

      expect(twenty.fake.list('people')).toEqual([
        {
          id: CREATED_PERSON_ID,
          phones: { primaryPhoneNumber: '+33612345678' },
        },
      ]);
    });

    it('should not create a person for an unnamed inbound call', async () => {
      resetFakeTwenty({ people: [] });

      await syncCall({ ...INBOUND_CALL, fromName: null });

      expect(twenty.fake.list('people')).toEqual([]);
      expect(getExternalPersonId()).toBeNull();
    });

    it('should create a person for an unnamed inbound call when contacts come from all calls', async () => {
      vi.stubEnv(
        ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy,
        ALLO_CONTACT_CREATION_POLICY.outboundAndInbound,
      );
      resetFakeTwenty({ people: [] });

      await syncCall({ ...INBOUND_CALL, fromName: null });

      expect(getExternalPersonId()).toBe(CREATED_PERSON_ID);
    });

    it('should create a person for an inbound call when contacts come from all calls', async () => {
      vi.stubEnv(
        ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy,
        ALLO_CONTACT_CREATION_POLICY.outboundAndInbound,
      );
      resetFakeTwenty({ people: [] });

      await syncCall(INBOUND_CALL);

      expect(getExternalPersonId()).toBe(CREATED_PERSON_ID);
    });

    it('should not create a person for an outbound call when contact creation is off', async () => {
      vi.stubEnv(
        ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy,
        ALLO_CONTACT_CREATION_POLICY.none,
      );
      resetFakeTwenty({ people: [] });

      await syncCall();

      expect(twenty.fake.list('people')).toEqual([]);
      expect(getExternalPersonId()).toBeNull();
    });

    const syncTrashedCall = async (
      people: Array<JsonRecord & { id: string }>,
    ) => {
      resetFakeTwenty({ people });
      twenty.fake.seed({
        collection: 'calls',
        records: [{ id: CALL_ID, title: 'Kept', deletedAt: '2026-12-09' }],
      });

      await syncCall();
    };

    it('should not create a person for a call in the trash', async () => {
      await syncTrashedCall([]);

      expect(twenty.fake.list('people')).toEqual([]);
    });

    it('should not give the number to a namesake for a call in the trash', async () => {
      await syncTrashedCall([NAMESAKE]);

      expect(twenty.fake.list('people')).toEqual([NAMESAKE]);
    });

    it('should not give the number to a namesake when name matching is off', async () => {
      vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isNameMatchingEnabled, 'false');
      resetFakeTwenty({ people: [NAMESAKE] });

      await syncCall(INBOUND_CALL);

      expect(twenty.fake.list('people')).toEqual([NAMESAKE]);
      expect(getExternalPersonId()).toBeNull();
    });

    it.each([
      { name: 'an outbound call', call: CALL },
      { name: 'an inbound call', call: INBOUND_CALL },
    ])(
      'should give the number to the only namesake without a phone on $name',
      async ({ call }) => {
        resetFakeTwenty({
          people: [
            {
              ...NAMESAKE,
              name: { firstName: 'marie', lastName: 'DUPONT' },
            },
          ],
        });

        await syncCall(call);

        expect(twenty.fake.list('people')).toEqual([
          {
            ...NAMESAKE,
            name: { firstName: 'marie', lastName: 'DUPONT' },
            phones: { primaryPhoneNumber: '+33612345678' },
            updatedAt: expect.any(String),
          },
        ]);
        expect(getExternalPersonId()).toBe('person-namesake');
      },
    );

    it('should reuse the namesake a concurrent delivery just gave the number to', async () => {
      resetFakeTwenty({ people: [NAMESAKE] });
      twenty.fake.runBeforeNextMutation({
        mutationName: 'updatePeople',
        run: () =>
          twenty.fake.seed({
            collection: 'people',
            records: [{ ...NAMESAKE, phones: MARIE.phones }],
          }),
      });

      await syncCall();

      expect(getExternalPersonId()).toBe('person-namesake');
      expect(twenty.fake.list('people')).toHaveLength(1);
    });

    it('should not link a namesake a concurrent delivery gave another number to', async () => {
      resetFakeTwenty({ people: [NAMESAKE] });
      twenty.fake.runBeforeNextMutation({
        mutationName: 'updatePeople',
        run: () =>
          twenty.fake.seed({
            collection: 'people',
            records: [
              {
                ...NAMESAKE,
                phones: {
                  primaryPhoneCallingCode: '+44',
                  primaryPhoneNumber: '7700900000',
                },
              },
            ],
          }),
      });

      await syncCall(INBOUND_CALL);

      expect(getExternalPersonId()).toBeNull();
    });

    it('should not match by name when two people share it', async () => {
      resetFakeTwenty({
        people: [NAMESAKE, { ...NAMESAKE, id: 'person-namesake-2' }],
      });

      await syncCall();

      expect(getExternalPersonId()).toBe(CREATED_PERSON_ID);
      expect(
        twenty.fake
          .list('people')
          .map(({ phones }) => phones)
          .slice(0, 2),
      ).toEqual([NAMESAKE.phones, NAMESAKE.phones]);
    });

    it('should not match a namesake who already has another number', async () => {
      resetFakeTwenty({
        people: [
          {
            ...NAMESAKE,
            phones: {
              primaryPhoneCallingCode: '+44',
              primaryPhoneNumber: '7700900000',
            },
          },
        ],
      });

      await syncCall(INBOUND_CALL);

      expect(getExternalPersonId()).toBeNull();
    });

    it('should not match a single first name to a namesake', async () => {
      resetFakeTwenty({
        people: [{ ...NAMESAKE, name: { firstName: 'Marie', lastName: '' } }],
      });

      await syncCall({ ...INBOUND_CALL, fromName: 'Marie' });

      expect(getExternalPersonId()).toBeNull();
    });

    it.each(['M_rie Dupont', 'Marie Dup%'])(
      'should not treat %s as a pattern',
      async (fromName) => {
        resetFakeTwenty({ people: [NAMESAKE] });

        await syncCall({ ...INBOUND_CALL, fromName });

        expect(getExternalPersonId()).toBeNull();
      },
    );

    it('should pick the namesake without a phone over one with another number', async () => {
      resetFakeTwenty({
        people: [
          {
            ...NAMESAKE,
            id: 'person-namesake-with-phone',
            phones: {
              primaryPhoneCallingCode: '+44',
              primaryPhoneNumber: '7700900000',
            },
          },
          NAMESAKE,
        ],
      });

      await syncCall(INBOUND_CALL);

      expect(getExternalPersonId()).toBe('person-namesake');
    });

    it('should link the person another delivery created at the same moment', async () => {
      resetFakeTwenty({ people: [] });
      twenty.fake.runBeforeNextMutation({
        mutationName: 'createPerson',
        run: () =>
          twenty.fake.seed({
            collection: 'people',
            records: [{ ...MARIE, id: CREATED_PERSON_ID }],
          }),
      });

      await syncCall();

      expect(getExternalPersonId()).toBe(CREATED_PERSON_ID);
      expect(twenty.fake.list('people')).toHaveLength(1);
    });

    it('should not link the person the app created once their number changed', async () => {
      resetFakeTwenty({
        people: [
          {
            id: CREATED_PERSON_ID,
            name: { firstName: 'Marie', lastName: 'Dupont' },
            phones: {
              primaryPhoneCallingCode: '+44',
              primaryPhoneNumber: '7700900000',
            },
          },
        ],
      });

      await syncCall({ ...CALL, toName: 'Paul Martin' });

      expect(getExternalPersonId()).toBeNull();
      expect(twenty.fake.list('people')).toHaveLength(1);
    });

    it('should not bring back a person someone deleted', async () => {
      const deletedPerson = {
        id: CREATED_PERSON_ID,
        deletedAt: '2026-12-10T09:00:00.000Z',
      };

      resetFakeTwenty({ people: [deletedPerson] });

      await syncCall();

      expect(getExternalPersonId()).toBeNull();
      expect(twenty.fake.list('people')).toEqual([deletedPerson]);
    });

    it('should not match a namesake who has an additional phone', async () => {
      resetFakeTwenty({
        people: [
          {
            ...NAMESAKE,
            phones: {
              primaryPhoneNumber: '',
              additionalPhones: [{ callingCode: '+44', number: '7700900000' }],
            },
          },
        ],
      });

      await syncCall(INBOUND_CALL);

      expect(getExternalPersonId()).toBeNull();
    });

    it('should match a namesake whose additional phones are an empty list', async () => {
      resetFakeTwenty({
        people: [
          {
            ...NAMESAKE,
            phones: { primaryPhoneNumber: '', additionalPhones: [] },
          },
        ],
      });

      await syncCall(INBOUND_CALL);

      expect(getExternalPersonId()).toBe('person-namesake');
    });

    it('should still save the call when Twenty refuses the new person', async () => {
      resetFakeTwenty({ people: [] });
      twenty.fake.runBeforeNextMutation({
        mutationName: 'createPerson',
        run: () => {
          throw new Error('Provided phone number is invalid');
        },
      });
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await expect(syncCall()).resolves.toEqual({
        outcome: 'CREATED',
        createdParticipantCount: 2,
        createdTargetCount: 0,
        personName: null,
      });
      expect(getExternalPersonId()).toBeNull();
    });

    it('should still save the call when Twenty refuses the number on the namesake', async () => {
      resetFakeTwenty({ people: [NAMESAKE] });
      twenty.fake.runBeforeNextMutation({
        mutationName: 'updatePeople',
        run: () => {
          throw new Error('Provided phone number is invalid');
        },
      });
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await syncCall(INBOUND_CALL);

      expect(getExternalPersonId()).toBeNull();
      expect(twenty.fake.list('people')).toEqual([NAMESAKE]);
    });
  });

  describe('call targets', () => {
    const buildTarget = (
      target: Partial<{
        targetPersonId: string;
        targetCompanyId: string;
        targetOpportunityId: string;
      }>,
    ) => ({
      id: computeAlloRecordId(
        `call-target:${CALL_ID}:${target.targetPersonId ?? ''}:${target.targetCompanyId ?? ''}:${target.targetOpportunityId ?? ''}`,
      ),
      callId: CALL_ID,
      targetPersonId: null,
      targetCompanyId: null,
      targetOpportunityId: null,
      ...target,
      isAutomaticallyAssigned: true,
      isManuallyAssigned: false,
    });

    beforeEach(() => {
      resetFakeTwenty({ people: [{ ...MARIE, companyId: 'company-acme' }] });
      twenty.fake.seed({
        collection: 'opportunities',
        records: [
          { id: 'opportunity-renewal', pointOfContactId: 'person-marie' },
          { id: 'opportunity-other', pointOfContactId: 'person-paul' },
        ],
      });
    });

    it('should file the call on the person, their company and their opportunities', async () => {
      // Mirrors the server guard that relation targets are readable by the role
      twenty.fake.runBeforeNextMutation({
        mutationName: 'createCallTargets',
        run: () => {
          const readableObjectUniversalIdentifiers =
            defaultFunctionRole.config.recordsPermissions?.objects
              ?.filter((object) => object.canReadAllRecords)
              .map((object) => object.objectUniversalIdentifier);

          for (const { universalIdentifier } of [
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company,
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity,
          ]) {
            if (
              !readableObjectUniversalIdentifiers?.includes(universalIdentifier)
            ) {
              throw new Error(
                'Relation target record is not readable by your current role',
              );
            }
          }
        },
      });

      await expect(syncCall()).resolves.toMatchObject({
        createdTargetCount: 3,
      });
      expect(twenty.fake.list('callTargets')).toEqual([
        buildTarget({ targetPersonId: 'person-marie' }),
        buildTarget({ targetCompanyId: 'company-acme' }),
        buildTarget({ targetOpportunityId: 'opportunity-renewal' }),
      ]);
    });

    it('should file the call on the person alone when they have no company', async () => {
      resetFakeTwenty();

      await syncCall();

      expect(twenty.fake.list('callTargets')).toEqual([
        buildTarget({ targetPersonId: 'person-marie' }),
      ]);
    });

    it('should file an unnamed call on the person created from the number', async () => {
      resetFakeTwenty({ people: [] });

      await expect(syncCall(UNNAMED_CALL)).resolves.toMatchObject({
        createdTargetCount: 1,
      });
      expect(twenty.fake.list('callTargets')).toEqual([
        buildTarget({ targetPersonId: CREATED_PERSON_ID }),
      ]);
    });

    it('should not file the call anywhere when no person matches', async () => {
      turnOffContactCreation();
      resetFakeTwenty({ people: [] });

      await expect(syncCall(UNNAMED_CALL)).resolves.toMatchObject({
        createdTargetCount: 0,
      });
      expect(twenty.fake.list('callTargets')).toEqual([]);
    });

    it('should not file the call on a person deleted while it was saved', async () => {
      twenty.fake.runBeforeNextMutation({
        mutationName: 'createCallParticipants',
        run: () =>
          twenty.fake.seed({
            collection: 'people',
            records: [{ ...MARIE, deletedAt: '2026-12-10T09:00:00.000Z' }],
          }),
      });

      await syncCall();

      expect(twenty.fake.list('callTargets')).toEqual([]);
    });

    it('should add no target twice when Allo delivers the call again', async () => {
      await syncCall();

      await expect(syncCall()).resolves.toMatchObject({
        createdTargetCount: 0,
      });
      expect(twenty.fake.list('callTargets')).toHaveLength(3);
    });

    it('should file the call on more targets than fit in one request', async () => {
      twenty.fake.seed({
        collection: 'opportunities',
        records: Array.from({ length: 198 }, (_, index) => ({
          id: `opportunity-${index}`,
          pointOfContactId: 'person-marie',
        })),
      });

      await expect(syncCall()).resolves.toMatchObject({
        createdTargetCount: 201,
      });
      await expect(syncCall()).resolves.toMatchObject({
        createdTargetCount: 0,
      });
      expect(twenty.fake.list('callTargets')).toHaveLength(201);
    });

    it('should not bring back a target the user deleted', async () => {
      const deletedTarget = {
        ...buildTarget({ targetCompanyId: 'company-acme' }),
        deletedAt: '2026-12-10T09:00:00.000Z',
      };

      twenty.fake.seed({ collection: 'callTargets', records: [deletedTarget] });

      await expect(syncCall()).resolves.toMatchObject({
        createdTargetCount: 2,
      });
      expect(twenty.fake.list('callTargets')).toContainEqual(deletedTarget);
      expect(twenty.fake.list('callTargets')).toHaveLength(3);
    });
  });
});
