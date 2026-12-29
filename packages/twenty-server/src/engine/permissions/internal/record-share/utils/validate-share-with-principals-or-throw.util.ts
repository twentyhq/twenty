/* @license Enterprise */

import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type RecordShareInput } from 'src/engine/permissions/internal/record-share/types/record-share-input.type';
import { assertRecordSharePrincipalExistsOrThrow } from 'src/engine/permissions/internal/record-share/utils/assert-record-share-principal-exists-or-throw.util';
import { resolveShareWithPrincipalOrThrow } from 'src/engine/permissions/internal/record-share/utils/resolve-share-with-principal-or-throw.util';
import { type ShareWithInput } from 'src/engine/permissions/record-share/types/share-with-input.type';

export const validateShareWithPrincipalsOrThrow = ({
  shareWith,
  flatWorkspaceMemberMaps,
  flatRoleMaps,
}: {
  shareWith: ShareWithInput[];
  flatWorkspaceMemberMaps: {
    byId: Partial<Record<string, Pick<FlatWorkspaceMember, 'deletedAt'>>>;
  };
  flatRoleMaps: Pick<FlatRoleMaps, 'universalIdentifierById'>;
}): Pick<RecordShareInput, 'principalId' | 'principalType' | 'accessLevel'>[] =>
  shareWith.map((shareWithEntry) => {
    const principal = resolveShareWithPrincipalOrThrow(shareWithEntry);

    assertRecordSharePrincipalExistsOrThrow({
      principal,
      flatWorkspaceMemberMaps,
      flatRoleMaps,
    });

    return principal;
  });
