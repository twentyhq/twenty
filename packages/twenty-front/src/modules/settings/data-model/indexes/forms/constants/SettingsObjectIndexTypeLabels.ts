import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { IndexType } from '~/generated-metadata/graphql';

export const SETTINGS_OBJECT_INDEX_TYPE_LABELS: Record<
  IndexType,
  MessageDescriptor
> = {
  [IndexType.BTREE]: msg`BTREE (default, good for sorting and equality)`,
  [IndexType.GIN]: msg`GIN (full-text search and JSONB)`,
};
