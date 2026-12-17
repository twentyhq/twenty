import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

export const ALWAYS_VISIBLE_FIELDS = {
  systemFieldNames: ['createdAt', 'createdBy', 'deletedAt'],
  standardFieldUniversalIdentifiers: [
    STANDARD_OBJECTS.message.fields.receivedAt.universalIdentifier,
    STANDARD_OBJECTS.timelineActivity.fields.happensAt.universalIdentifier,
  ],
} as const;
