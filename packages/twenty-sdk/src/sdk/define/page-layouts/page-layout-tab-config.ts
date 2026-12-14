import { type PageLayoutTabManifest } from 'twenty-shared/application';

import { type AllowRuleExpression } from '@/sdk/define/conditional-availability/allow-rule-expression.type';

export type PageLayoutTabConfig = Omit<
  AllowRuleExpression<PageLayoutTabManifest>,
  'pageLayoutUniversalIdentifier'
> & {
  pageLayoutUniversalIdentifier: string;
};
