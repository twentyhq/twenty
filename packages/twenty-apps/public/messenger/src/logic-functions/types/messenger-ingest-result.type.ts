export type MessengerIngestResult = {
  ingestedMessageCount: number;
  matchedPersonCount: number;
  createdPersonCount: number;
  importedAttachmentCount: number;
  skippedReason?: 'NOT_SELECTED' | 'NO_MESSAGES' | 'NO_HANDLE' | 'NO_CONTACT';
};
