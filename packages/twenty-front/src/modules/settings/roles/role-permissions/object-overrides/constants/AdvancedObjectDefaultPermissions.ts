import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

export const ADVANCED_OBJECT_DEFAULT_PERMISSIONS = {
  noAccessObjectUniversalIdentifiers: [
    STANDARD_OBJECTS.message.universalIdentifier,
    STANDARD_OBJECTS.messageThread.universalIdentifier,
    STANDARD_OBJECTS.messageChannelMessageAssociation.universalIdentifier,
    STANDARD_OBJECTS.messageChannelMessageAssociationMessageFolder
      .universalIdentifier,
    STANDARD_OBJECTS.calendarEvent.universalIdentifier,
    STANDARD_OBJECTS.calendarChannelEventAssociation.universalIdentifier,
  ],
  objectsFollowingAChannelRecord: [
    {
      objectUniversalIdentifier:
        STANDARD_OBJECTS.attachment.universalIdentifier,
      channelRecordFieldUniversalIdentifier:
        STANDARD_OBJECTS.attachment.fields.targetMessage.universalIdentifier,
    },
    {
      objectUniversalIdentifier:
        STANDARD_OBJECTS.callRecording.universalIdentifier,
      channelRecordFieldUniversalIdentifier:
        STANDARD_OBJECTS.callRecording.fields.calendarEvent.universalIdentifier,
    },
  ],
} as const;
