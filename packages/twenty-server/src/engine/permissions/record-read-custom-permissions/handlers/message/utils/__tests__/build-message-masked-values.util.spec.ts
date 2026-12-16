import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';

import { buildMessageMaskedValues } from 'src/engine/permissions/record-read-custom-permissions/handlers/message/utils/build-message-masked-values.util';

describe('buildMessageMaskedValues', () => {
  it('should mask the subject with the rest of the content', () => {
    expect(buildMessageMaskedValues({ isSubjectVisible: false })).toEqual({
      subject: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      attachments: [],
      searchVector: null,
    });
  });

  it('should leave the subject out when the channel shares it', () => {
    expect(buildMessageMaskedValues({ isSubjectVisible: true })).toEqual({
      text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      attachments: [],
      searchVector: null,
    });
  });
});
