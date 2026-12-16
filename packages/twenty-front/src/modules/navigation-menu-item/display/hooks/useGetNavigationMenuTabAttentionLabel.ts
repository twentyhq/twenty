import { useLingui } from '@lingui/react/macro';
import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';

export const useGetNavigationMenuTabAttentionLabel = () => {
  const { t } = useLingui();

  return ({
    tabName,
    attentionLevel,
  }: {
    tabName: string;
    attentionLevel: InboxAttentionLevel;
  }) => {
    switch (attentionLevel) {
      case INBOX_ATTENTION_LEVEL.RED:
        return t`${tabName}, needs your attention`;
      case INBOX_ATTENTION_LEVEL.GRAY:
        return t`${tabName}, has updates`;
      default:
        return tabName;
    }
  };
};
