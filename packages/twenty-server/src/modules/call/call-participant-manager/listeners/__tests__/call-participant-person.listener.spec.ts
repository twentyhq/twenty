import { Test } from '@nestjs/testing';

import {
  ObjectRecordCreateEvent,
  ObjectRecordDeleteEvent,
  ObjectRecordUpdateEvent,
} from 'twenty-shared/database-events';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { type PhonesMetadata } from 'twenty-shared/types';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { CallParticipantMatchParticipantJob } from 'src/modules/call/call-participant-manager/jobs/call-participant-match-participant.job';
import { CallParticipantPersonListener } from 'src/modules/call/call-participant-manager/listeners/call-participant-person.listener';
import { PersonWorkspaceEntity } from 'src/modules/person/standard-objects/person.workspace-entity';

const WORKSPACE_ID = 'workspace-id';
const PERSON_ID = 'person-id';

const NO_PHONES: PhonesMetadata = {
  primaryPhoneNumber: '',
  primaryPhoneCountryCode: 'FR',
  primaryPhoneCallingCode: '',
  additionalPhones: [],
};

const FRENCH_PHONES: PhonesMetadata = {
  ...NO_PHONES,
  primaryPhoneNumber: '7 31 42 58 64',
  primaryPhoneCallingCode: '+33',
};

const buildPerson = ({
  phones,
  jobTitle = '',
}: {
  phones: PhonesMetadata;
  jobTitle?: string;
}): PersonWorkspaceEntity => {
  const person = new PersonWorkspaceEntity();

  person.id = PERSON_ID;
  person.phones = phones;
  person.jobTitle = jobTitle;

  return person;
};

const buildBatch = <TEvent>(event: TEvent): WorkspaceEventBatch<TEvent> => ({
  name: 'person',
  workspaceId: WORKSPACE_ID,
  objectMetadata: getFlatObjectMetadataMock({
    universalIdentifier: STANDARD_OBJECTS.person.universalIdentifier,
    nameSingular: 'person',
  }),
  events: [event],
});

const buildUpdateBatch = ({
  before,
  after,
}: {
  before: PersonWorkspaceEntity;
  after: PersonWorkspaceEntity;
}) => {
  const event = new ObjectRecordUpdateEvent<PersonWorkspaceEntity>();

  event.recordId = PERSON_ID;
  event.properties = { before, after, updatedFields: [], diff: {} };

  return buildBatch(event);
};

describe('CallParticipantPersonListener', () => {
  const add = jest.fn();

  const createListener = async () => {
    const module = await Test.createTestingModule({
      providers: [
        CallParticipantPersonListener,
        {
          provide: getQueueToken(MessageQueue.messagingQueue),
          useValue: { add },
        },
      ],
    }).compile();

    return module.get(CallParticipantPersonListener);
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('enqueues nothing when an update does not touch phones', async () => {
    const listener = await createListener();

    await listener.handleUpdatedEvent(
      buildUpdateBatch({
        before: buildPerson({ phones: FRENCH_PHONES, jobTitle: 'Engineer' }),
        after: buildPerson({ phones: FRENCH_PHONES, jobTitle: 'Manager' }),
      }),
    );

    expect(add).not.toHaveBeenCalled();
  });

  it('enqueues nothing when phones are rewritten to the same numbers', async () => {
    const listener = await createListener();

    await listener.handleUpdatedEvent(
      buildUpdateBatch({
        before: buildPerson({ phones: FRENCH_PHONES }),
        after: buildPerson({
          phones: { ...FRENCH_PHONES, primaryPhoneNumber: '731425864' },
        }),
      }),
    );

    expect(add).not.toHaveBeenCalled();
  });

  it('enqueues the canonical phones before and after a phone change', async () => {
    const listener = await createListener();

    await listener.handleUpdatedEvent(
      buildUpdateBatch({
        before: buildPerson({ phones: FRENCH_PHONES }),
        after: buildPerson({
          phones: {
            ...NO_PHONES,
            additionalPhones: [
              { number: '2025550147', callingCode: '+1', countryCode: 'US' },
            ],
          },
        }),
      }),
    );

    expect(add).toHaveBeenCalledWith(
      CallParticipantMatchParticipantJob.name,
      {
        workspaceId: WORKSPACE_ID,
        changedPersonHandles: {
          handles: ['+33731425864', '+12025550147'],
          changedPersonIds: [PERSON_ID],
        },
      },
      { workspaceId: WORKSPACE_ID, isWorkspaceJob: true },
    );
  });

  it('enqueues a created person only when it has a phone', async () => {
    const listener = await createListener();
    const withoutPhone = new ObjectRecordCreateEvent<PersonWorkspaceEntity>();

    withoutPhone.recordId = PERSON_ID;
    withoutPhone.properties = { after: buildPerson({ phones: NO_PHONES }) };

    await listener.handleCreatedEvent(buildBatch(withoutPhone));

    expect(add).not.toHaveBeenCalled();

    const withPhone = new ObjectRecordCreateEvent<PersonWorkspaceEntity>();

    withPhone.recordId = PERSON_ID;
    withPhone.properties = { after: buildPerson({ phones: FRENCH_PHONES }) };

    await listener.handleCreatedEvent(buildBatch(withPhone));

    expect(add).toHaveBeenCalledWith(
      CallParticipantMatchParticipantJob.name,
      {
        workspaceId: WORKSPACE_ID,
        changedPersonHandles: {
          handles: ['+33731425864'],
          changedPersonIds: [PERSON_ID],
        },
      },
      { workspaceId: WORKSPACE_ID, isWorkspaceJob: true },
    );
  });

  it('enqueues the phones of a destroyed person', async () => {
    const listener = await createListener();
    const person = buildPerson({ phones: FRENCH_PHONES });
    const event = new ObjectRecordDeleteEvent<PersonWorkspaceEntity>();

    event.recordId = PERSON_ID;
    event.properties = {
      before: person,
      after: person,
      updatedFields: [],
      diff: {},
    };

    await listener.handleDestroyedEvent(buildBatch(event));

    expect(add).toHaveBeenCalledWith(
      CallParticipantMatchParticipantJob.name,
      {
        workspaceId: WORKSPACE_ID,
        changedPersonHandles: {
          handles: ['+33731425864'],
          changedPersonIds: [PERSON_ID],
        },
      },
      { workspaceId: WORKSPACE_ID, isWorkspaceJob: true },
    );
  });
});
