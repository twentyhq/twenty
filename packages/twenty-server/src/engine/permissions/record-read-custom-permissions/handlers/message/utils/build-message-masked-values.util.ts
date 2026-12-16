import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';

export const buildMessageMaskedValues = ({
  isSubjectVisible,
}: {
  isSubjectVisible: boolean;
}): Record<string, unknown> => ({
  text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  attachments: [],
  // Holds the indexed words of the message
  searchVector: null,
  ...(!isSubjectVisible && {
    subject: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  }),
});
