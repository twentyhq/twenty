import { type RecordToolVerb } from '../types/RecordToolVerb';

// Generic record tools take the object as an argument
export const GENERIC_RECORD_TOOL_VERBS: Record<string, RecordToolVerb> = {
  find_records: 'find',
  group_records: 'group',
  create_records: 'create',
  upsert_records: 'save',
  update_record: 'update',
  update_records: 'update',
  delete_records: 'delete',
  merge_records: 'merge',
};

// Per-object tools carry the object in their name, such as find_many_people
export const RECORD_TOOL_PREFIX_VERBS: [string, RecordToolVerb][] = [
  ['find_many_', 'find'],
  ['find_one_', 'find'],
  ['group_by_', 'group'],
  ['create_one_', 'create'],
  ['create_many_', 'create'],
  ['update_one_', 'update'],
  ['update_many_', 'update'],
  ['upsert_many_', 'save'],
  ['delete_one_', 'delete'],
  ['delete_many_', 'delete'],
  ['merge_many_', 'merge'],
];
