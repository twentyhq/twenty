import { CONDITIONAL_EVALUATION_FUNCTIONS } from '@/conditional-evaluation/common/constants/ConditionalEvaluationFunctions';
import { type ConditionalEvaluationConfiguration } from '@/conditional-evaluation/common/types/ConditionalEvaluationConfiguration';
import { expressionComparisonOperatorSchema } from '@/expression/utils/expressionComparisonOperatorSchema';
import { type CommandMenuContextApi } from '@/types/CommandMenuContextApi';

export const COMMAND_MENU_ITEM_CONDITIONAL_EVALUATION_CONFIGURATION = {
  variables: {
    pageType: true,
    isInSidePanel: true,
    isInSplitView: true,
    panePosition: true,
    isDashboardPageLayoutInEditMode: true,
    isLayoutCustomizationModeEnabled: true,
    favoriteRecordIds: true,
    isSelectAll: true,
    hasAnySoftDeleteFilterOnView: true,
    numberOfSelectedRecords: true,
    objectPermissions: true,
    selectedRecords: true,
    currentRecord: true,
    currentRole: true,
    currentWorkspaceMember: true,
    device: true,
    featureFlags: true,
    permissionFlags: true,
    targetObjectReadPermissions: true,
    targetObjectWritePermissions: true,
    canImpersonate: true,
    canAccessFullAdminPanel: true,
    objectMetadataItem: true,
    objectMetadataLabel: true,
    nativePageKey: true,
    coreObjectName: true,
    currentView: true,
  } as const satisfies Record<keyof CommandMenuContextApi, true>,
  functions: CONDITIONAL_EVALUATION_FUNCTIONS,
  comparisonOperators: expressionComparisonOperatorSchema.options,
} as const satisfies ConditionalEvaluationConfiguration;
