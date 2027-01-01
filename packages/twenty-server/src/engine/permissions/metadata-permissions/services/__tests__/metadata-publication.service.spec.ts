import { ItemPermissionFlag } from 'twenty-shared/constants';

import { MetadataPublicationService } from 'src/engine/permissions/metadata-permissions/services/metadata-publication.service';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';
import { type SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

const PRIVATE = { isPrivate: true };
const PUBLIC = { isPrivate: false };

const assertCanBecomePublic = ({
  from,
  to,
  canCreate,
}: {
  from: { isPrivate: boolean } | undefined;
  to: { isPrivate: boolean };
  canCreate: boolean;
}) =>
  new MetadataPublicationService({
    hasPermissionFlag: async () => canCreate,
  } as unknown as SettingPermissionsService).assertCanBecomePublicOrThrow({
    from,
    to,
    createPermissionFlag: ItemPermissionFlag.WORKFLOW_CREATE,
    authContext: undefined,
  });

describe('MetadataPublicationService', () => {
  it.each([
    ['creating a public item', undefined],
    ['making a private item public', PRIVATE],
  ])('should require the create flag when %s', async (_, from) => {
    await expect(
      assertCanBecomePublic({ from, to: PUBLIC, canCreate: false }),
    ).rejects.toThrow(PermissionsException);
    await expect(
      assertCanBecomePublic({ from, to: PUBLIC, canCreate: true }),
    ).resolves.toBeUndefined();
  });

  it.each([
    ['creating a private item', undefined, PRIVATE],
    ['changing an item that is already public', PUBLIC, PUBLIC],
    ['making a public item private', PUBLIC, PRIVATE],
  ])('should not require the create flag when %s', async (_, from, to) => {
    await expect(
      assertCanBecomePublic({ from, to, canCreate: false }),
    ).resolves.toBeUndefined();
  });
});
