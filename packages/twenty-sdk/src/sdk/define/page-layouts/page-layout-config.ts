import { type PageLayoutManifest } from 'twenty-shared/application';

import { type AllowRuleExpression } from '@/sdk/define/conditional-availability/allow-rule-expression.type';

export type PageLayoutConfig = AllowRuleExpression<PageLayoutManifest>;
