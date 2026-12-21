import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewType } from 'twenty-shared/types';

import { buildInboxSenderViewFieldUpdates } from 'src/database/commands/upgrade-version-command/2-75/utils/build-inbox-sender-view-field-updates.util';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';

const NOW = '2026-12-21T14:53:53.175Z';
const APPLICATION = 'application';
const VIEW = {
  applicationUniversalIdentifier: APPLICATION,
  objectMetadataUniversalIdentifier:
    STANDARD_OBJECTS.inboxThread.universalIdentifier,
  type: ViewType.LIST,
  isPrivate: false,
  viewFieldUniversalIdentifiers: ['title', 'channel', 'sender', 'message'],
};

const buildField = ({
  fieldName,
  position,
  overrides = null,
}: {
  fieldName: keyof typeof STANDARD_OBJECTS.inboxThread.fields;
  position: number;
  overrides?: FlatViewField['overrides'];
}) => ({
  applicationUniversalIdentifier: APPLICATION,
  fieldMetadataUniversalIdentifier:
    STANDARD_OBJECTS.inboxThread.fields[fieldName].universalIdentifier,
  position,
  isActive: true,
  isCanonical: true,
  isVisible: true,
  overrides,
});

const FIELDS = {
  title: buildField({ fieldName: 'title', position: 0 }),
  channel: buildField({ fieldName: 'channelId', position: 1 }),
  sender: buildField({
    fieldName: 'lastMessageSenderWorkspaceMemberId',
    position: 2,
  }),
  message: buildField({ fieldName: 'lastMessageText', position: 3 }),
};

const DEFAULT_INPUT = {
  views: [VIEW],
  applicationUniversalIdentifier: APPLICATION,
  viewFieldsByUniversalIdentifier: FIELDS,
  now: NOW,
};

describe('buildInboxSenderViewFieldUpdates', () => {
  it('hides only the separate sender and skips the list on a second run', () => {
    const updates = buildInboxSenderViewFieldUpdates(DEFAULT_INPUT);

    expect(updates).toEqual([
      { ...FIELDS.sender, isVisible: false, updatedAt: NOW },
    ]);
    expect(
      buildInboxSenderViewFieldUpdates({
        ...DEFAULT_INPUT,
        viewFieldsByUniversalIdentifier: { ...FIELDS, sender: updates[0] },
      }),
    ).toEqual([]);
  });

  it('leaves private lists, tables and views owned by another application alone', () => {
    expect(
      buildInboxSenderViewFieldUpdates({
        ...DEFAULT_INPUT,
        views: [
          { ...VIEW, isPrivate: true },
          { ...VIEW, type: ViewType.TABLE },
          { ...VIEW, applicationUniversalIdentifier: 'another-application' },
        ],
      }),
    ).toEqual([]);
  });

  it('respects custom field order, hidden previews and visibility overrides', () => {
    for (const fields of [
      { ...FIELDS, sender: { ...FIELDS.sender, position: 4 } },
      { ...FIELDS, message: { ...FIELDS.message, isVisible: false } },
      {
        ...FIELDS,
        sender: buildField({
          fieldName: 'lastMessageSenderWorkspaceMemberId',
          position: 2,
          overrides: { custom: { isVisible: true } },
        }),
      },
    ]) {
      expect(
        buildInboxSenderViewFieldUpdates({
          ...DEFAULT_INPUT,
          viewFieldsByUniversalIdentifier: fields,
        }),
      ).toEqual([]);
    }
  });
});
