import { PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageLayoutFilterQueryParamKey';
import z from 'zod';

export const pageLayoutFilterUrlQueryParamsSchema = z.object({
  [PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY]: z
    .record(z.string(), z.unknown())
    .optional(),
});
