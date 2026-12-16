import { COMMAND_MENU_ITEM_CONDITIONAL_EVALUATION_CONFIGURATION } from '@/conditional-evaluation/common/constants/CommandMenuItemConditionalEvaluationConfiguration';
import { NAVIGATION_MENU_ITEM_CONDITIONAL_EVALUATION_CONFIGURATION } from '@/conditional-evaluation/common/constants/NavigationMenuItemConditionalEvaluationConfiguration';
import { PAGE_LAYOUT_CONDITIONAL_EVALUATION_CONFIGURATION } from '@/conditional-evaluation/common/constants/PageLayoutConditionalEvaluationConfiguration';
import { type ConditionalEvaluationConfiguration } from '@/conditional-evaluation/common/types/ConditionalEvaluationConfiguration';
import { type AllMetadataName } from '@/metadata/types/AllMetadataName';

export const CONDITIONAL_EVALUATION_CONFIGURATION_BY_METADATA_NAME = {
  pageLayoutWidget: PAGE_LAYOUT_CONDITIONAL_EVALUATION_CONFIGURATION,
  pageLayoutTab: PAGE_LAYOUT_CONDITIONAL_EVALUATION_CONFIGURATION,
  commandMenuItem: COMMAND_MENU_ITEM_CONDITIONAL_EVALUATION_CONFIGURATION,
  navigationMenuItem: NAVIGATION_MENU_ITEM_CONDITIONAL_EVALUATION_CONFIGURATION,
  viewField: PAGE_LAYOUT_CONDITIONAL_EVALUATION_CONFIGURATION,
} as const satisfies Partial<
  Record<AllMetadataName, ConditionalEvaluationConfiguration>
>;
