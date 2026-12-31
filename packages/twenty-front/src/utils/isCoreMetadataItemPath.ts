import { AppPath } from 'twenty-shared/types';

import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const isCoreMetadataItemPath = (pathname: string) =>
  isMatchingPathname(pathname, AppPath.AgentIndexPage) ||
  isMatchingPathname(pathname, AppPath.AgentShowPage) ||
  isMatchingPathname(pathname, AppPath.LogicFunctionIndexPage) ||
  isMatchingPathname(pathname, AppPath.LogicFunctionShowPage) ||
  isMatchingPathname(pathname, AppPath.WebhookIndexPage) ||
  isMatchingPathname(pathname, AppPath.WebhookNewPage) ||
  isMatchingPathname(pathname, AppPath.WebhookShowPage);
