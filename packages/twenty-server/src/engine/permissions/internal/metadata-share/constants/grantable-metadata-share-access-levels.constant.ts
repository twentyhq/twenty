/* @license Enterprise */

import { RecordShareAccessLevel } from 'twenty-shared/types';

// FULL lets its holder manage sharing, which stays with the creator of a private item
export const GRANTABLE_METADATA_SHARE_ACCESS_LEVELS: RecordShareAccessLevel[] =
  [RecordShareAccessLevel.READ, RecordShareAccessLevel.READ_WRITE];
