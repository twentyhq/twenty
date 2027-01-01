import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { buildInboxObjectLabelUpdates } from 'src/database/commands/upgrade-version-command/2-77/utils/build-inbox-object-label-updates.util';
import { getStandardFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const NOW = '2026-12-29T13:00:00.000Z';
const LABEL_CHANGES = [
  {
    universalIdentifier: STANDARD_OBJECTS.inboxThread.universalIdentifier,
    previousLabel: 'Chat',
    previousDescription: 'Agent chat thread',
    expectedLabel: 'Inbox thread',
    expectedDescription: 'A conversation in the inbox',
  },
  {
    universalIdentifier: STANDARD_OBJECTS.inboxThreadTarget.universalIdentifier,
    previousLabel: 'Agent chat thread target',
    previousDescription: 'Record an agent chat thread is attached to',
    expectedLabel: 'Inbox thread target',
    expectedDescription: 'A record linked to an inbox thread',
  },
  {
    universalIdentifier:
      STANDARD_OBJECTS.inboxThreadParticipant.universalIdentifier,
    previousLabel: 'Chat thread participant',
    previousDescription: 'Read and inbox state of a member in a chat thread',
    expectedLabel: 'Inbox thread participant',
    expectedDescription: 'Read status and inbox state for a member of a thread',
  },
  {
    universalIdentifier: STANDARD_OBJECTS.inboxMessage.universalIdentifier,
    previousLabel: 'Agent message',
    previousDescription: 'Agent message',
    expectedLabel: 'Inbox message',
    expectedDescription: 'A message in an inbox thread',
  },
  {
    universalIdentifier: STANDARD_OBJECTS.inboxMessagePart.universalIdentifier,
    previousLabel: 'Agent message part',
    previousDescription: 'Agent message part',
    expectedLabel: 'Inbox message part',
    expectedDescription: 'Part of an inbox message',
  },
  {
    universalIdentifier:
      STANDARD_OBJECTS.inboxMessageReaction.universalIdentifier,
    previousLabel: 'Chat message reaction',
    previousDescription:
      'Emoji reaction of a workspace member to a chat message',
    expectedLabel: 'Inbox message reaction',
    expectedDescription: 'An emoji reaction to an inbox message',
  },
];

const previousObjects = LABEL_CHANGES.map(
  ({ universalIdentifier, previousLabel, previousDescription }) =>
    getStandardFlatObjectMetadataMock({
      universalIdentifier,
      labelSingular: previousLabel,
      labelPlural: `${previousLabel}s`,
      description: previousDescription,
    }),
);

const buildUpdates = (objects: FlatObjectMetadata[]) =>
  buildInboxObjectLabelUpdates({
    flatObjectMetadataMaps: {
      byUniversalIdentifier: Object.fromEntries(
        objects.map((object) => [object.universalIdentifier, object]),
      ),
    },
    now: NOW,
  });

describe('buildInboxObjectLabelUpdates', () => {
  it('updates all six standard objects in one pass and skips them on the next', () => {
    const updated = buildUpdates(previousObjects);

    expect(updated).toHaveLength(LABEL_CHANGES.length);

    for (const {
      universalIdentifier,
      expectedLabel,
      expectedDescription,
    } of LABEL_CHANGES) {
      expect(updated).toContainEqual(
        expect.objectContaining({
          universalIdentifier,
          labelSingular: expectedLabel,
          labelPlural: `${expectedLabel}s`,
          description: expectedDescription,
        }),
      );
    }

    expect(buildUpdates(updated)).toEqual([]);
  });

  it('preserves custom values and workspace overrides independently', () => {
    const [thread, target] = previousObjects;
    const customizedThread = {
      ...thread,
      labelPlural: 'Conversations',
      overrides: { 'workspace-app': { labelSingular: 'Discussion' } },
    };
    const customizedTarget = {
      ...target,
      labelSingular: 'Link',
      description: 'Linked record',
    };

    expect(buildUpdates([customizedThread, customizedTarget])).toEqual(
      expect.arrayContaining([
        {
          ...customizedThread,
          labelSingular: 'Inbox thread',
          description: 'A conversation in the inbox',
          updatedAt: NOW,
        },
        {
          ...customizedTarget,
          labelPlural: 'Inbox thread targets',
          updatedAt: NOW,
        },
      ]),
    );
  });

  it('ignores unrelated objects and objects owned by another application', () => {
    const [thread] = previousObjects;

    expect(
      buildUpdates([
        { ...thread, universalIdentifier: 'custom-object' },
        { ...thread, applicationUniversalIdentifier: 'other-app' },
      ]),
    ).toEqual([]);
  });
});
