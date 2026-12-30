import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useMemo } from 'react';
import { IconBrandTypescript, IconPlayerPlay, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { CommandMenuButton } from '@/command-menu/components/CommandMenuButton';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { CoreObjectPinnedCommandMenuItems } from '@/object-core/commands/components/CoreObjectPinnedCommandMenuItems';
import { CORE_LOGIC_FUNCTION_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionTestCommandId';
import { CoreObjectIdentifierBar } from '@/object-core/components/CoreObjectIdentifierBar';
import { CoreObjectShowPageTabList } from '@/object-core/components/CoreObjectShowPageTabList';
import { CoreLogicFunctionDeleteConfirmationDialog } from '@/object-core/logic-functions/components/CoreLogicFunctionDeleteConfirmationDialog';
import { CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID } from '@/object-core/logic-functions/constants/CoreLogicFunctionDeleteDialogId';
import { useCoreLogicFunctionPermissions } from '@/object-core/logic-functions/hooks/useCoreLogicFunctionPermissions';
import { useOpenCoreLogicFunctionTestSidePanel } from '@/object-core/logic-functions/hooks/useOpenCoreLogicFunctionTestSidePanel';
import { getCoreLogicFunctionBreadcrumbLinks } from '@/object-core/logic-functions/utils/getCoreLogicFunctionBreadcrumbLinks';
import { RecordShowPageResourceEffect } from '@/object-record/record-show/components/RecordShowPageResourceEffect';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsLogicFunctionDetailTabContent } from '@/settings/logic-functions/components/SettingsLogicFunctionDetailTabContent';
import { useLogicFunctionDetail } from '@/settings/logic-functions/hooks/useLogicFunctionDetail';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { type FindOneLogicFunctionQuery } from '~/generated-metadata/graphql';
import { PageContentSkeletonLoader } from '~/loading/components/PageContentSkeletonLoader';

const StyledIcon = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex-shrink: 0;
`;

type CoreLogicFunctionContentProps = {
  logicFunction: FindOneLogicFunctionQuery['findOneLogicFunction'];
};

export const CoreLogicFunctionContent = ({
  logicFunction,
}: CoreLogicFunctionContentProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { openDialog } = useDialog();
  const { openCoreLogicFunctionTestSidePanel } =
    useOpenCoreLogicFunctionTestSidePanel();

  const { canTest, canDelete } = useCoreLogicFunctionPermissions(logicFunction);

  const tabListComponentInstanceId = `core-logic-function-${logicFunction.id}`;

  const logicFunctionDetail = useLogicFunctionDetail({
    logicFunctionId: logicFunction.id,
    applicationId: logicFunction.applicationId,
    tabListComponentInstanceId,
    hasTestTab: false,
  });
  const { formValues, onChange, loading, isReadonly, tabs, activeTabId } =
    logicFunctionDetail;

  const logicFunctionRecord = useMemo(
    () => ({
      __typename: 'LogicFunction',
      id: logicFunction.id,
      name: logicFunction.name,
      createdAt: logicFunction.createdAt,
    }),
    [logicFunction.id, logicFunction.name, logicFunction.createdAt],
  );

  if (loading) {
    return <PageContentSkeletonLoader />;
  }

  const handleRename = async (name: string) => {
    if (!isNonEmptyString(name.trim())) {
      return false;
    }

    void onChange('name')(name);

    return true;
  };

  const title = isNonEmptyString(formValues.name)
    ? formValues.name
    : t`Untitled`;

  return (
    <>
      <RecordShowPageResourceEffect
        loading={false}
        record={logicFunctionRecord}
        recordId={logicFunction.id}
      />
      <PageTitle title={title} />
      <PageCardLayout
        header={
          <PageCardHeader
            links={getCoreLogicFunctionBreadcrumbLinks([{ children: title }])}
            actionButton={
              <>
                {canTest && (
                  <CommandMenuButton
                    command={{
                      key: CORE_LOGIC_FUNCTION_TEST_COMMAND_ID,
                      label: t`Test Function`,
                      shortLabel: t`Test`,
                      Icon: IconPlayerPlay,
                    }}
                    onClick={() =>
                      openCoreLogicFunctionTestSidePanel(logicFunction.id)
                    }
                  />
                )}
                {canDelete && (
                  <Button
                    size="sm"
                    variant="outline"
                    startIcon={<IconTrash />}
                    onClick={() =>
                      openDialog(CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID)
                    }
                  >{t`Delete`}</Button>
                )}
                <CoreObjectPinnedCommandMenuItems
                  commandMenuInstanceId={tabListComponentInstanceId}
                  containerType={CommandMenuItemContainerType.ShowPageHeader}
                />
                <SidePanelToggleButton />
              </>
            }
          />
        }
      >
        <CoreObjectIdentifierBar
          recordId={logicFunction.id}
          name={formValues.name}
          namePlaceholder={t`Untitled`}
          onRename={handleRename}
          isReadOnly={isReadonly}
          avatar={
            <StyledIcon>
              <IconBrandTypescript
                aria-hidden
                size={theme.icon.size.lg}
                stroke={theme.icon.stroke.sm}
              />
            </StyledIcon>
          }
          tabList={
            <CoreObjectShowPageTabList
              aria-label={t`Function sections`}
              activeTabId={activeTabId ?? 'settings'}
              componentInstanceId={tabListComponentInstanceId}
              tabs={tabs}
            />
          }
        />
        <SettingsPageContainer>
          <SettingsLogicFunctionDetailTabContent
            logicFunctionId={logicFunction.id}
            logicFunctionDetail={logicFunctionDetail}
          />
        </SettingsPageContainer>
      </PageCardLayout>
      {canDelete && (
        <CoreLogicFunctionDeleteConfirmationDialog
          logicFunctionId={logicFunction.id}
        />
      )}
    </>
  );
};
