import { LogicFunctionCodeEditor } from '@/logic-functions/components/LogicFunctionCodeEditor';
import { type LogicFunctionCodeEditorFile } from '@/logic-functions/types/LogicFunctionCodeEditorFile';
import { LOGIC_FUNCTION_TAB_LIST_COMPONENT_ID } from '@/logic-functions/constants/LogicFunctionTabListComponentId';
import { TabList } from '@/ui/layout/tab-list/components/TabList';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { CodeEditorHeader } from 'twenty-ui/components/code-editor';
import { useLingui } from '@lingui/react/macro';

const StyledTabListContainer = styled.div`
  > * {
    border-bottom: none;
  }
`;

export const LogicFunctionCodeEditorTab = ({
  files,
  onChange,
  applicationVariableKeys,
}: {
  files: LogicFunctionCodeEditorFile[];
  onChange: (value: string) => void;
  applicationVariableKeys?: string[];
}) => {
  const { t } = useLingui();
  const activeTabId = useAtomComponentStateValue(
    activeTabIdComponentState,
    LOGIC_FUNCTION_TAB_LIST_COMPONENT_ID,
  );
  const HeaderTabList = (
    <StyledTabListContainer>
      <TabList
        aria-label={t`Function files`}
        tabs={files.map((file) => {
          return { id: file.path, title: file.path.split('/').at(-1) || '' };
        })}
        componentInstanceId={LOGIC_FUNCTION_TAB_LIST_COMPONENT_ID}
      />
    </StyledTabListContainer>
  );

  return (
    <Section.Root>
      <Section.Header
        title={t`Code your function`}
        description={t`Write your function (in typescript) below`}
      />
      <CodeEditorHeader startElement={HeaderTabList} />
      {activeTabId && (
        <LogicFunctionCodeEditor
          files={files}
          currentFilePath={activeTabId}
          onChange={(newCodeValue) => {
            if (!isDefined(newCodeValue)) {
              return;
            }

            onChange(newCodeValue);
          }}
          applicationVariableKeys={applicationVariableKeys}
        />
      )}
    </Section.Root>
  );
};
