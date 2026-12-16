import { PAGE_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageFilterQueryParamKey';
import z from 'zod';

export const pageFilterUrlQueryParamsSchema = z.object({
  [PAGE_FILTER_QUERY_PARAM_KEY]: z.record(z.string(), z.unknown()).optional(),
});
