import { memoizeLeastRecentlyUsed } from '@/utils/cache/memoizeLeastRecentlyUsed';
import { expressionParser } from '@/utils/expression/expressionParser';

const PARSED_EXPRESSION_CACHE_MAX_SIZE = 500;

export const parseExpression = memoizeLeastRecentlyUsed({
  compute: (source) => expressionParser.parse(source),
  maxEntries: PARSED_EXPRESSION_CACHE_MAX_SIZE,
});
