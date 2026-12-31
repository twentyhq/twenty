import { PageLayoutType } from 'twenty-shared/types';

export const isPageType = (type: PageLayoutType): boolean =>
  type === PageLayoutType.DASHBOARD || type === PageLayoutType.STANDALONE_PAGE;
