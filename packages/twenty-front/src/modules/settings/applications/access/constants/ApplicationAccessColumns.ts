import { APPLICATION_ACCESS_COLUMN_KEYS } from '@/settings/applications/access/constants/ApplicationAccessColumnKeys';
import { type ApplicationAccessColumn } from '@/settings/applications/access/types/ApplicationAccessColumn';

export const APPLICATION_ACCESS_COLUMNS = Object.keys(
  APPLICATION_ACCESS_COLUMN_KEYS,
) as ApplicationAccessColumn[];
