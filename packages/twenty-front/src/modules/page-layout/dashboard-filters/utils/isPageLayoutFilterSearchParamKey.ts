import { PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageLayoutFilterQueryParamKey';

export const isPageLayoutFilterSearchParamKey = (key: string) =>
  key.startsWith(`${PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY}[`);
