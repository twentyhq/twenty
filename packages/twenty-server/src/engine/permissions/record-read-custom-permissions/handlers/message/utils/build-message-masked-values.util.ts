import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';

export const buildMessageMaskedValues = ({
  isSubjectVisible,
}: {
  isSubjectVisible: boolean;
}) => ({
  text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  attachments: [],
  searchVector: null,
  ...(!isSubjectVisible && {
    subject: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  }),
});
