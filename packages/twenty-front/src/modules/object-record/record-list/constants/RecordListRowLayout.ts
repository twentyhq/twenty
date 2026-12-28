import { THEME_COMMON } from 'twenty-ui/theme';

export const RECORD_LIST_ROW_LAYOUT = {
  fieldGap: 3 * THEME_COMMON.spacingMultiplicator,
  compact: {
    paddingInline: 1.5 * THEME_COMMON.spacingMultiplicator,
    columnGap: 3 * THEME_COMMON.spacingMultiplicator,
    avatarColumnWidth: 0,
  },
  twoLine: {
    paddingInline: 4 * THEME_COMMON.spacingMultiplicator,
    columnGap: 4 * THEME_COMMON.spacingMultiplicator,
    avatarColumnWidth: 6 * THEME_COMMON.spacingMultiplicator,
  },
};
