import { RECORD_INDEX_QUERY_PARAM_PREFIXES } from '@/object-record/record-index/constants/RecordIndexQueryParamPrefixes';

export const removeRecordIndexQueryParams = (
  searchParams: URLSearchParams,
): URLSearchParams => {
  const remainingSearchParams = new URLSearchParams(searchParams);

  for (const key of Array.from(remainingSearchParams.keys())) {
    if (
      RECORD_INDEX_QUERY_PARAM_PREFIXES.some((prefix) => key.startsWith(prefix))
    ) {
      remainingSearchParams.delete(key);
    }
  }

  return remainingSearchParams;
};
