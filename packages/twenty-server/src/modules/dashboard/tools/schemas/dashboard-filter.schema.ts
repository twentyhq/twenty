import { PAGE_LAYOUT_FILTER_TYPES } from 'twenty-shared/constants';
import { ViewFilterOperand } from 'twenty-shared/types';
import { z } from 'zod';

export const dashboardFilterBindingSchema = z.strictObject({
  widgetId: z.uuid().describe('The chart widget this filter applies to'),
  fieldName: z
    .string()
    .optional()
    .describe("Field on the widget's object that the filter filters"),
  fieldMetadataId: z
    .uuid()
    .optional()
    .describe('UUID alternative to fieldName'),
  relationTargetFieldName: z
    .string()
    .optional()
    .describe(
      'For a relation field, a field on the related object to filter instead (e.g. company → employees)',
    ),
  relationTargetFieldMetadataId: z
    .uuid()
    .optional()
    .describe('UUID alternative to relationTargetFieldName'),
  subFieldName: z
    .string()
    .optional()
    .describe('Sub-field of a composite field (e.g. amountMicros)'),
});

const dashboardFilterSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe('ID of an existing filter to keep or edit. Omit to add one.'),
  label: z.string().min(1).describe('Label shown on the dashboard'),
  type: z.enum(PAGE_LAYOUT_FILTER_TYPES),
  sourceObjectName: z
    .string()
    .optional()
    .describe('SELECT only: object of the select field the options come from'),
  sourceFieldName: z
    .string()
    .optional()
    .describe(
      'SELECT only: select or multi-select field the options come from',
    ),
  sourceFieldMetadataId: z
    .uuid()
    .optional()
    .describe(
      'SELECT only: UUID alternative to sourceObjectName + sourceFieldName',
    ),
  targetObjectName: z
    .string()
    .optional()
    .describe('RELATION only: object whose records the filter picks'),
  targetObjectMetadataId: z
    .uuid()
    .optional()
    .describe('RELATION only: UUID alternative to targetObjectName'),
  defaultValue: z
    .strictObject({
      operand: z.enum(ViewFilterOperand),
      value: z
        .string()
        .describe(
          'Same format as a view filter value. RELATION: JSON array of record ids. SELECT: JSON array of option values.',
        ),
    })
    .nullable()
    .optional()
    .describe(
      'Value applied when the dashboard opens. Omit to keep it, null to clear it.',
    ),
  bindings: z
    .array(dashboardFilterBindingSchema)
    .describe(
      'Widgets the filter applies to, with the field it filters on each',
    ),
});

export const updateDashboardFiltersSchema = z.strictObject({
  dashboardId: z.uuid().describe('The UUID of the dashboard'),
  filters: z
    .array(dashboardFilterSchema)
    .describe(
      'The full list of dashboard filters, in display order. Filters left out are removed.',
    ),
});
