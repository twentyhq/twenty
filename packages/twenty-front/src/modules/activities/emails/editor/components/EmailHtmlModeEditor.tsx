import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type editor } from 'monaco-editor';
import { type ReactNode, useId, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { CodeEditor } from 'twenty-ui/components/code-editor';
import { LightIconButton, SegmentedControl } from 'twenty-ui/components/input';
import { IconMaximize } from 'twenty-ui/icon';
import { Field } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';

import { EmailHtmlPreview } from '@/activities/emails/editor/components/EmailHtmlPreview';
import { type EmailHtmlModeView } from '@/activities/emails/types/EmailHtmlModeView';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { useFullScreenModal } from '@/ui/layout/fullscreen/hooks/useFullScreenModal';
import { type BreadcrumbProps } from '@/ui/navigation/bread-crumb/types/BreadcrumbProps';

const StyledPane = styled.div<{ hasFieldChrome: boolean }>`
  border: ${({ hasFieldChrome }) =>
    hasFieldChrome
      ? `1px solid ${themeCssVariables.border.color.medium}`
      : 'none'};
  border-radius: ${({ hasFieldChrome }) =>
    hasFieldChrome ? themeCssVariables.border.radius.md : '0'};
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  min-height: 0;
  overflow: hidden;
`;

const StyledToolbar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
`;

const StyledToolbarActions = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledVariablePickerSlot = styled.div`
  height: ${themeCssVariables.spacing[9]};
  position: relative;
  width: ${themeCssVariables.spacing[9]};
`;

const StyledFullScreenLayout = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledFullScreenToolbar = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  justify-content: flex-end;
`;

const StyledSplit = styled.div`
  display: grid;
  flex: 1;
  gap: ${themeCssVariables.spacing[3]};
  grid-template-columns: 1fr 1fr;
  min-height: 0;
`;

const StyledSplitPane = styled.div`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  min-height: 0;
  overflow: auto;
`;

const StyledContent = styled.div`
  flex-grow: 1;
  min-height: 0;
  overflow: auto;
`;

type EmailHtmlModeEditorProps = {
  html: string;
  onHtmlChange: (html: string) => void;
  readonly?: boolean;
  label?: string;
  hasFieldChrome: boolean;
  minHeight: number;
  initialView: EmailHtmlModeView;
  VariablePicker?: VariablePickerComponent;
  actions?: ReactNode;
  enableFullScreen?: boolean;
  fullScreenBreadcrumbs?: BreadcrumbProps['links'];
};

export const EmailHtmlModeEditor = ({
  html,
  onHtmlChange,
  readonly = false,
  label,
  hasFieldChrome,
  minHeight,
  initialView,
  VariablePicker,
  actions,
  enableFullScreen = false,
  fullScreenBreadcrumbs,
}: EmailHtmlModeEditorProps) => {
  const { t } = useLingui();
  const instanceId = useId();
  const isMobile = useIsMobile();
  const [isFullScreen, setIsFullScreen] = useState(false);
  const { renderFullScreenModal } = useFullScreenModal({
    links: fullScreenBreadcrumbs ?? [{ children: t`HTML email` }],
    onClose: () => setIsFullScreen(false),
    hasClosePageButton: !isMobile,
  });
  const [view, setView] = useState<EmailHtmlModeView>(
    readonly ? 'preview' : initialView,
  );
  const [codeEditor, setCodeEditor] = useState<editor.IStandaloneCodeEditor>();

  const handleVariableSelect = (variableName: string) => {
    if (!isDefined(codeEditor)) {
      return;
    }

    const selection = codeEditor.getSelection();

    if (isDefined(selection)) {
      codeEditor.executeEdits('variable-picker', [
        { range: selection, text: variableName, forceMoveMarkers: true },
      ]);
    }

    codeEditor.focus();
  };

  const isCodeViewShown = view === 'code' && !readonly && !isFullScreen;
  const isFullScreenEnabled = enableFullScreen && !readonly;

  const variablePicker = isDefined(VariablePicker) ? (
    <StyledVariablePickerSlot>
      <VariablePicker
        instanceId={instanceId}
        multiline
        onVariableSelect={handleVariableSelect}
      />
    </StyledVariablePickerSlot>
  ) : null;

  const renderCodeEditor = (codeEditorHeight: number | string) => (
    <CodeEditor
      variant="borderless"
      language="html"
      value={html}
      height={codeEditorHeight}
      resizable={hasFieldChrome && !isFullScreen}
      autoHeight={!hasFieldChrome && !isFullScreen}
      options={{ wordWrap: 'on', minimap: { enabled: false }, tabSize: 2 }}
      onMount={setCodeEditor}
      onChange={(value) => onHtmlChange(value ?? '')}
    />
  );

  // Side by side needs room: the inline field shows one view at a time.
  const fullScreenOverlay = isFullScreenEnabled
    ? renderFullScreenModal(
        <StyledFullScreenLayout data-globally-prevent-click-outside="true">
          <StyledFullScreenToolbar>
            {actions}
            {variablePicker}
          </StyledFullScreenToolbar>
          <StyledSplit>
            <StyledSplitPane>{renderCodeEditor('100%')}</StyledSplitPane>
            <StyledSplitPane>
              <EmailHtmlPreview html={html} minHeight={minHeight} />
            </StyledSplitPane>
          </StyledSplit>
        </StyledFullScreenLayout>,
        isFullScreen,
      )
    : null;

  return (
    <>
      <FormFieldInputContainer>
        {isDefined(label) && <Field.Label>{label}</Field.Label>}
        <StyledPane hasFieldChrome={hasFieldChrome}>
          {!readonly && (
            <StyledToolbar>
              <SegmentedControl
                aria-label={t`HTML view`}
                size="sm"
                itemWidth="content"
                value={view}
                onValueChange={setView}
                options={[
                  { value: 'preview', label: t`Preview` },
                  { value: 'code', label: t`Code` },
                ]}
              />
              <StyledToolbarActions>
                {!isFullScreen && actions}
                {isFullScreenEnabled && !isFullScreen && (
                  <LightIconButton
                    size="sm"
                    emphasis="subtle"
                    aria-label={t`Expand to full screen`}
                    onClick={() => setIsFullScreen(true)}
                  >
                    <IconMaximize />
                  </LightIconButton>
                )}
                {isCodeViewShown && variablePicker}
              </StyledToolbarActions>
            </StyledToolbar>
          )}
          <StyledContent>
            {isCodeViewShown ? (
              renderCodeEditor(Math.max(minHeight, 400))
            ) : (
              <EmailHtmlPreview html={html} minHeight={minHeight} />
            )}
          </StyledContent>
        </StyledPane>
      </FormFieldInputContainer>
      {fullScreenOverlay}
    </>
  );
};
