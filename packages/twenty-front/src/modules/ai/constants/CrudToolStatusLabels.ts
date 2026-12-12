import { msg } from '@lingui/core/macro';
import { type DatabaseCrudOperation } from 'twenty-shared/ai';

import { type ToolStatusLabels } from '@/ai/types/ToolStatusLabels';

export const CRUD_TOOL_STATUS_LABELS: Record<
  DatabaseCrudOperation,
  ToolStatusLabels
> = {
  find_many: {
    loading: msg`Searching {objectLabel}`,
    completed: msg`Searched {objectLabel}`,
  },
  find_one: {
    loading: msg`Finding {objectLabel}`,
    completed: msg`Found {objectLabel}`,
  },
  group_by: {
    loading: msg`Grouping {objectLabel}`,
    completed: msg`Grouped {objectLabel}`,
  },
  create_one: {
    loading: msg`Creating {objectLabel}`,
    completed: msg`Created {objectLabel}`,
  },
  create_many: {
    loading: msg`Creating {objectLabel}`,
    completed: msg`Created {objectLabel}`,
  },
  update_one: {
    loading: msg`Updating {objectLabel}`,
    completed: msg`Updated {objectLabel}`,
  },
  update_many: {
    loading: msg`Updating {objectLabel}`,
    completed: msg`Updated {objectLabel}`,
  },
  upsert_many: {
    loading: msg`Upserting {objectLabel}`,
    completed: msg`Upserted {objectLabel}`,
  },
  delete_one: {
    loading: msg`Deleting {objectLabel}`,
    completed: msg`Deleted {objectLabel}`,
  },
  delete_many: {
    loading: msg`Deleting {objectLabel}`,
    completed: msg`Deleted {objectLabel}`,
  },
  restore_many: {
    loading: msg`Restoring {objectLabel}`,
    completed: msg`Restored {objectLabel}`,
  },
  destroy_many: {
    loading: msg`Permanently deleting {objectLabel}`,
    completed: msg`Permanently deleted {objectLabel}`,
  },
  merge_many: {
    loading: msg`Merging {objectLabel}`,
    completed: msg`Merged {objectLabel}`,
  },
};
