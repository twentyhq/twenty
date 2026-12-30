import { buildMetadataSharing } from '@/metadata-sharing/utils/buildMetadataSharing';
import {
  MetadataShareAccessLevel,
  RecordSharePrincipalType,
  RecordShareRowCause,
} from '~/generated-metadata/graphql';

describe('buildMetadataSharing', () => {
  it('should list the owner before the people they shared with', () => {
    const { shares } = buildMetadataSharing({
      metadataSharing: {
        __typename: 'MetadataSharingDTO',
        roles: [],
        shares: [
          {
            __typename: 'MetadataShareDTO',
            id: 'share',
            principalId: 'jane',
            principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
            accessLevel: MetadataShareAccessLevel.RUNNER,
          },
        ],
      },
      isPrivate: true,
      ownerWorkspaceMemberId: 'alex',
    });

    expect(
      shares.map(({ principalId, rowCause }) => ({ principalId, rowCause })),
    ).toEqual([
      { principalId: 'alex', rowCause: RecordShareRowCause.OWNER },
      { principalId: 'jane', rowCause: RecordShareRowCause.MANUAL },
    ]);
  });
});
