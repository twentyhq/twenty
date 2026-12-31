/* @license Enterprise */

import { SET_METADATA_SHARE_MUTATION } from 'test/integration/metadata/suites/metadata-share/utils/set-metadata-share-mutation.constant';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';

export const setMetadataShare = ({
  metadataName,
  metadataId,
  token,
  accessLevel = MetadataShareAccessLevel.EDITOR,
  ...principal
}: {
  metadataName: 'WORKFLOW' | 'AGENT' | 'VIEW' | 'PAGE_LAYOUT';
  metadataId: string;
  token?: string;
  accessLevel?: MetadataShareAccessLevel;
  workspaceMemberId?: string;
  roleId?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: SET_METADATA_SHARE_MUTATION,
      variables: {
        metadata: { metadataName, metadataId },
        principal,
        accessLevel,
      },
    },
    token,
  );
