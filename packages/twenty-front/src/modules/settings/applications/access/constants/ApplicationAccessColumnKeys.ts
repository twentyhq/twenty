import { type ApplicationAccessColumn } from '@/settings/applications/access/types/ApplicationAccessColumn';

export const APPLICATION_ACCESS_COLUMN_KEYS = {
  read: {
    role: 'canReadAllObjectRecords',
    objectPermission: 'canReadObjectRecords',
    requested: 'canReadAllRecords',
  },
  create: {
    role: 'canCreateAllObjectRecords',
    objectPermission: 'canCreateObjectRecords',
    requested: 'canCreateAllRecords',
  },
  update: {
    role: 'canUpdateAllObjectRecords',
    objectPermission: 'canUpdateObjectRecords',
    requested: 'canUpdateAllRecords',
  },
  softDelete: {
    role: 'canSoftDeleteAllObjectRecords',
    objectPermission: 'canSoftDeleteObjectRecords',
    requested: 'canSoftDeleteAllRecords',
  },
  destroy: {
    role: 'canDestroyAllObjectRecords',
    objectPermission: 'canDestroyObjectRecords',
    requested: 'canDestroyAllRecords',
  },
} as const satisfies Record<
  ApplicationAccessColumn,
  { role: string; objectPermission: string; requested: string }
>;

export const APPLICATION_ACCESS_COLUMNS = Object.keys(
  APPLICATION_ACCESS_COLUMN_KEYS,
) as ApplicationAccessColumn[];
