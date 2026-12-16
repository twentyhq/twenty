import { type DatabaseCrudOperation } from 'twenty-shared/ai';
import {
  type IconComponent,
  IconArrowMerge,
  IconLayoutList,
  IconPencil,
  IconPlus,
  IconRestore,
  IconSearch,
  IconTrash,
  IconTrashX,
} from 'twenty-ui/icon';

export const RECORD_TOOL_OPERATION_ICONS: Record<
  DatabaseCrudOperation,
  IconComponent
> = {
  find_many: IconSearch,
  find_one: IconSearch,
  group_by: IconLayoutList,
  create_one: IconPlus,
  create_many: IconPlus,
  update_one: IconPencil,
  update_many: IconPencil,
  upsert_many: IconPencil,
  delete_one: IconTrash,
  delete_many: IconTrash,
  restore_many: IconRestore,
  destroy_many: IconTrashX,
  merge_many: IconArrowMerge,
};
