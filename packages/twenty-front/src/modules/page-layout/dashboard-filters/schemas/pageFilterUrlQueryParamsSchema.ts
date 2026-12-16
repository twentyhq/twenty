import { PAGE_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageFilterQueryParamKey';
import { ViewFilterOperand } from 'twenty-shared/types';
import z from 'zod';

export const pageFilterUrlQueryParamsSchema = z.object({
  [PAGE_FILTER_QUERY_PARAM_KEY]: z
    .record(z.string(), z.partialRecord(z.enum(ViewFilterOperand), z.string()))
    .optional(),
});
