import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type editor, type IRange } from 'monaco-editor';
import { type ReactNode, useId, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { CodeEditor } from 'twenty-ui/components/code-editor';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconMaximize } from 'twenty-ui/icon';
import { Field } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';

import { EmailBodyViewControls } from '@/activities/emails/editor/components/EmailBodyViewControls';
import { EmailHtmlPreview } from '@/activities/emails/editor/components/EmailHtmlPreview';
import { type EmailBodyView } from '@/activities/emails/types/EmailBodyView';
import { type EmailHtmlInsertionTarget } from '@/activities/emails/types/EmailHtmlInsertionTarget';
import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';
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

// Reserves the variable picker's height so the toolbar keeps its size when switching views.
const StyledToolbarActions = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-height: ${themeCssVariables.spacing[9]};
`;

const StyledVariablePickerSlot = styled.div`
  height: ${themeCssVariables.spacing[9]};
  position: relative;
  width: ${themeCssVariables.spacing[9]};
`;

const StyledFullScreenPanes = styled.div`
  display: grid;
  flex: 1;
  gap: ${themeCssVariables.spacing[3]};
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  min-height: 0;
`;

const StyledFullScreenPane = styled.div`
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

const StyledInlineSplit = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-height: 100%;

  > :last-child {
    border-left: 1px solid ${themeCssVariables.border.color.light};
  }
`;

type EmailHtmlModeEditorProps = {
  html: string;
  onHtmlChange: (html: string) => void;
  readonly?: boolean;
  label?: string;
  hasFieldChrome: boolean;
  minHeight: number;
  initialView: EmailBodyView;
  isWideLayout: boolean;
  device: EmailPreviewDevice;
  onDeviceChange: (device: EmailPreviewDevice) => void;
  VariablePicker?: VariablePickerComponent;
  actions?: ReactNode;
  enableFullScreen?: boolean;
  fullScreenBreadcrumbs?: BreadcrumbProps['links'];
  onInsertionTargetChange?: (
    insertionTarget: EmailHtmlInsertionTarget | null,
  ) => void;
};

export const EmailHtmlModeEditor = ({
  html,
  onHtmlChange,
  readonly = false,
  label,
  hasFieldChrome,
  minHeight,
  initialView,
  isWideLayout,
  device,
  onDeviceChange,
  VariablePicker,
  actions,
  enableFullScreen = false,
  fullScreenBreadcrumbs,
  onInsertionTargetChange,
}: EmailHtmlModeEditorProps) => {
  const { t } = useLingui();
  const instanceId = useId();
  const isMobile = useIsMobile();
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [view, setView] = useState<EmailBodyView>(
    readonly ? 'preview' : initialView,
  );
  const [codeEditor, setCodeEditor] = useState<editor.IStandaloneCodeEditor>();
  const [lastSelection, setLastSelection] = useState<IRange>();
  const [pendingInsertion, setPendingInsertion] = useState<string>();

  // A narrow editor can't show both panes, so side by side falls back to the code.
  const inlineView: EmailBodyView =
    !isWideLayout && view === 'split' ? 'edit' : view;
  const isFullScreenEnabled = enableFullScreen && !readonly;
  const isInlineCodeShown =
    inlineView !== 'preview' && !readonly && !isFullScreen;
  // A code editor unmounted by a view switch keeps its instance but loses its model.
  const isCodeEditorMounted = isDefined(codeEditor?.getModel());

  const insertIntoCodeEditor = ({
    mountedCodeEditor,
    text,
    range,
  }: {
    mountedCodeEditor: editor.IStandaloneCodeEditor;
    text: string;
    range: IRange;
  }) => {
    mountedCodeEditor.executeEdits('email-insertion', [
      { range, text, forceMoveMarkers: true },
    ]);
    mountedCodeEditor.focus();
  };

  // From the preview, text lands where the cursor last was, else just before </body>.
  const getRestoredInsertionRange = (
    mountedCodeEditor: editor.IStandaloneCodeEditor,
  ): IRange | undefined => {
    if (isDefined(lastSelection)) {
      return lastSelection;
    }

    const model = mountedCodeEditor.getModel();

    if (!isDefined(model)) {
      return undefined;
    }

    const bodyEndOffset = model.getValue().toLowerCase().lastIndexOf('</body>');
    const position = model.getPositionAt(
      bodyEndOffset === -1 ? model.getValueLength() : bodyEndOffset,
    );

    return {
      startLineNumber: position.lineNumber,
      startColumn: position.column,
      endLineNumber: position.lineNumber,
      endColumn: position.column,
    };
  };

  const insertAtCursor = (text: string) => {
    const selection = codeEditor?.getSelection();

    if (isDefined(codeEditor) && isCodeEditorMounted && isDefined(selection)) {
      insertIntoCodeEditor({
        mountedCodeEditor: codeEditor,
        text,
        range: selection,
      });

      return;
    }

    setPendingInsertion(text);
    setView(isWideLayout || isFullScreen ? 'split' : 'edit');
  };

  const handleCodeEditorMount = (
    mountedCodeEditor: editor.IStandaloneCodeEditor,
  ) => {
    setCodeEditor(mountedCodeEditor);
    mountedCodeEditor.onDidChangeCursorSelection(({ selection }) =>
      setLastSelection(selection),
    );

    if (isDefined(lastSelection)) {
      mountedCodeEditor.setSelection(lastSelection);
      mountedCodeEditor.revealRangeInCenter(lastSelection);
    }

    const insertionRange = isDefined(pendingInsertion)
      ? getRestoredInsertionRange(mountedCodeEditor)
      : undefined;

    if (isDefined(pendingInsertion) && isDefined(insertionRange)) {
      insertIntoCodeEditor({
        mountedCodeEditor,
        text: pendingInsertion,
        range: insertionRange,
      });
      mountedCodeEditor.revealRangeInCenter(insertionRange);
      setPendingInsertion(undefined);
    }
  };

  // Re-registers on every render so the side panel always inserts with the current editor.
  const handlePaneRef = (pane: HTMLDivElement | null) => {
    onInsertionTargetChange?.(
      isDefined(pane) && !readonly ? { html, insertAtCursor } : null,
    );
  };

  const variablePicker = isDefined(VariablePicker) ? (
    <StyledVariablePickerSlot>
      <VariablePicker
        instanceId={instanceId}
        multiline
        onVariableSelect={insertAtCursor}
      />
    </StyledVariablePickerSlot>
  ) : null;

  const { renderFullScreenModal } = useFullScreenModal({
    links: fullScreenBreadcrumbs ?? [{ children: t`HTML email` }],
    onClose: () => setIsFullScreen(false),
    hasClosePageButton: !isMobile,
    actions: (
      <>
        <EmailBodyViewControls
          view={view}
          onViewChange={setView}
          device={device}
          onDeviceChange={onDeviceChange}
          editsCode
          isWideLayout
        />
        {actions}
        {view !== 'preview' && variablePicker}
      </>
    ),
  });

  const handleExpand = () => {
    setView('split');
    setIsFullScreen(true);
  };

  const renderCodeEditor = (codeEditorHeight: number | string) => (
    <CodeEditor
      variant="borderless"
      language="html"
      value={html}
      height={codeEditorHeight}
      resizable={hasFieldChrome && !isFullScreen}
      autoHeight={!hasFieldChrome && !isFullScreen}
      options={{ wordWrap: 'on', minimap: { enabled: false }, tabSize: 2 }}
      onMount={handleCodeEditorMount}
      onChange={(value) => onHtmlChange(value ?? '')}
    />
  );

  const renderPreview = (previewDevice: EmailPreviewDevice) => (
    <EmailHtmlPreview
      html={html}
      minHeight={minHeight}
      device={previewDevice}
    />
  );

  const inlineDevice = isWideLayout ? device : 'desktop';
  const inlineCodeEditorHeight = Math.max(minHeight, 400);

  const renderInlineContent = () => {
    if (!isInlineCodeShown) {
      return renderPreview(inlineDevice);
    }

    if (inlineView === 'split') {
      return (
        <StyledInlineSplit>
          <div>{renderCodeEditor(inlineCodeEditorHeight)}</div>
          <div>{renderPreview(inlineDevice)}</div>
        </StyledInlineSplit>
      );
    }

    return renderCodeEditor(inlineCodeEditorHeight);
  };

  const fullScreenOverlay = isFullScreenEnabled
    ? renderFullScreenModal(
        <div data-globally-prevent-click-outside="true">
          <StyledFullScreenPanes>
            {view !== 'preview' && (
              <StyledFullScreenPane>
                {renderCodeEditor('100%')}
              </StyledFullScreenPane>
            )}
            {view !== 'edit' && (
              <StyledFullScreenPane>
                {renderPreview(device)}
              </StyledFullScreenPane>
            )}
          </StyledFullScreenPanes>
        </div>,
        isFullScreen,
      )
    : null;

  const isToolbarShown = !readonly || isWideLayout;

  return (
    <>
      <FormFieldInputContainer>
        {isDefined(label) && <Field.Label>{label}</Field.Label>}
        <StyledPane ref={handlePaneRef} hasFieldChrome={hasFieldChrome}>
          {isToolbarShown && (
            <StyledToolbar>
              <EmailBodyViewControls
                view={inlineView}
                onViewChange={setView}
                device={device}
                onDeviceChange={onDeviceChange}
                editsCode
                isWideLayout={isWideLayout}
                readonly={readonly}
              />
              <StyledToolbarActions>
                {!isFullScreen && actions}
                {isFullScreenEnabled && !isFullScreen && (
                  <LightIconButton
                    size="sm"
                    emphasis="subtle"
                    aria-label={t`Expand to full screen`}
                    onClick={handleExpand}
                  >
                    <IconMaximize />
                  </LightIconButton>
                )}
                {isInlineCodeShown && variablePicker}
              </StyledToolbarActions>
            </StyledToolbar>
          )}
          <StyledContent>{renderInlineContent()}</StyledContent>
        </StyledPane>
      </FormFieldInputContainer>
      {fullScreenOverlay}
    </>
  );
};
