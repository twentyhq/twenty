import { type RecordsPermissionsGrant } from '@/application/rolePermissionGrantsSchema';

// the API, the settings screens and AI scopes expose no create switch, so an unset create follows update at the same level
export const resolveCreateGrant = ({
  canCreateAllRecords,
  canUpdateAllRecords,
}: Pick<
  RecordsPermissionsGrant,
  'canCreateAllRecords' | 'canUpdateAllRecords'
>): boolean | undefined => canCreateAllRecords ?? canUpdateAllRecords;
