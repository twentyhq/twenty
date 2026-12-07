import { useLingui } from '@lingui/react/macro';
import { type InboxAttentionLevel } from 'twenty-shared/ai';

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
      case 'RED':
        return t`${tabName}, needs your attention`;
      case 'GRAY':
        return t`${tabName}, has updates`;
      default:
        return tabName;
    }
  };
};
