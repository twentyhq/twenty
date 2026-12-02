import { COMPOSITE_FIELD_TYPE_SUB_FIELDS_NAMES } from 'twenty-shared/constants';
import { FILTERABLE_FIELD_TYPES } from 'twenty-shared/types';
import {
  recordFilterGroupSchema,
  recordFilterSchema,
  recordSortSchema,
} from 'twenty-shared/workflow';
import { z } from 'zod';

import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';

const subFieldNameSchema = z
  .enum(
    Object.values(COMPOSITE_FIELD_TYPE_SUB_FIELDS_NAMES).flatMap((fields) =>
      Object.values(fields),
    ),
  )
  .nullish();

const parentViewSchema = z.object({
  parentViewComponentId: z.string().min(1),
  parentViewObjectNameSingular: z.string().min(1),
  parentViewFilterGroups: z.array(recordFilterGroupSchema),
  parentViewFilters: z.array(
    recordFilterSchema.extend({
      id: z.string(),
      type: z.enum([...FILTERABLE_FIELD_TYPES, 'TS_VECTOR']),
      value: z.string(),
      label: z.string(),
      displayValue: z.string(),
      displayAvatarUrl: z.string().optional(),
      recordFilterGroupId: z.string().optional(),
      subFieldName: subFieldNameSchema,
      rlsDynamicValue: z
        .object({
          workspaceMemberFieldMetadataId: z.string(),
          workspaceMemberSubFieldName: z.string().nullish(),
        })
        .nullish(),
    }),
  ),
  parentViewSorts: z.array(
    recordSortSchema.extend({
      id: z.string(),
      relationTargetFieldMetadataId: z.string().nullish(),
    }),
  ),
}) satisfies z.ZodType<RecordShowParentView>;

export const isRecordShowParentView = (
  value: unknown,
): value is RecordShowParentView => parentViewSchema.safeParse(value).success;
