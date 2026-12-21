import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';

const {
  title,
  channelId,
  lastMessageSenderWorkspaceMemberId,
  lastMessageText,
} = STANDARD_OBJECTS.inboxThread.fields;

const PREVIOUS_VISIBLE_FIELDS = [
  title,
  channelId,
  lastMessageSenderWorkspaceMemberId,
  lastMessageText,
];

type InboxView = Pick<
  FlatView,
  | 'applicationUniversalIdentifier'
  | 'objectMetadataUniversalIdentifier'
  | 'type'
  | 'isPrivate'
  | 'viewFieldUniversalIdentifiers'
>;

type InboxViewField = Pick<
  FlatViewField,
  | 'applicationUniversalIdentifier'
  | 'fieldMetadataUniversalIdentifier'
  | 'isActive'
  | 'isCanonical'
  | 'isVisible'
  | 'position'
  | 'overrides'
>;

export const buildInboxSenderViewFieldUpdates = <
  TViewField extends InboxViewField,
>({
  views,
  viewFieldsByUniversalIdentifier,
  applicationUniversalIdentifier,
  now,
}: {
  views: InboxView[];
  viewFieldsByUniversalIdentifier: Partial<Record<string, TViewField>>;
  applicationUniversalIdentifier: string;
  now: string;
}) =>
  views.flatMap((view) => {
    if (
      view.applicationUniversalIdentifier !== applicationUniversalIdentifier ||
      view.objectMetadataUniversalIdentifier !==
        STANDARD_OBJECTS.inboxThread.universalIdentifier ||
      view.type !== ViewType.LIST ||
      view.isPrivate
    ) {
      return [];
    }

    const fields = view.viewFieldUniversalIdentifiers
      .map((identifier) => viewFieldsByUniversalIdentifier[identifier])
      .filter(isDefined);

    if (fields.some((field) => isDefined(field.overrides))) {
      return [];
    }

    const visibleFields = fields
      .filter((field) => field.isActive && field.isVisible)
      .sort((left, right) => left.position - right.position);

    const hasDefaultLayout =
      visibleFields.length === PREVIOUS_VISIBLE_FIELDS.length &&
      visibleFields.every(
        (field, index) =>
          field.isCanonical &&
          field.applicationUniversalIdentifier ===
            applicationUniversalIdentifier &&
          field.fieldMetadataUniversalIdentifier ===
            PREVIOUS_VISIBLE_FIELDS[index].universalIdentifier,
      );

    if (!hasDefaultLayout) {
      return [];
    }

    const sender = visibleFields.find(
      (field) =>
        field.fieldMetadataUniversalIdentifier ===
        lastMessageSenderWorkspaceMemberId.universalIdentifier,
    );

    return isDefined(sender)
      ? [{ ...sender, isVisible: false, updatedAt: now }]
      : [];
  });
