import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { type Editor } from '@tiptap/core';
import { type Monaco } from '@monaco-editor/react';
import { type editor } from 'monaco-editor';
import {
  type ComponentProps,
  type DragEvent,
  type ReactNode,
  useCallback,
  useId,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import {
  buildHtmlModeEmailDocument,
  type EmailDocumentMode,
  isDefined,
} from 'twenty-shared/utils';
import { CodeEditor } from 'twenty-ui/components/code-editor';
import { useToast } from 'twenty-ui/components/feedback';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconMaximize } from 'twenty-ui/icon';
import { Field } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';

import { EmailBodyDeviceMenuSection } from '@/activities/emails/editor/components/EmailBodyDeviceMenuSection';
import { EmailBodyModeMenuSection } from '@/activities/emails/editor/components/EmailBodyModeMenuSection';
import { EmailBodyOptionsMenu } from '@/activities/emails/editor/components/EmailBodyOptionsMenu';
import { EmailBodyViewMenuSection } from '@/activities/emails/editor/components/EmailBodyViewMenuSection';
import { EmailDocumentPreview } from '@/activities/emails/editor/components/EmailDocumentPreview';
import { EMAIL_BODY_WIDE_LAYOUT_MIN_WIDTH } from '@/activities/emails/editor/constants/EmailBodyWideLayoutMinWidth';
import { EMPTY_EMAIL_BODY } from '@/activities/emails/editor/constants/EmptyEmailBody';
import { useCompileEmailDocumentHtml } from '@/activities/emails/editor/hooks/useCompileEmailDocumentHtml';
import { getEmailBodyMode } from '@/activities/emails/editor/utils/getEmailBodyMode';
import { type ActiveEmailEditor } from '@/activities/emails/types/ActiveEmailEditor';
import { type EmailBodyView } from '@/activities/emails/types/EmailBodyView';
import { type EmailHtmlVariableCompletionComponent } from '@/activities/emails/types/EmailHtmlVariableCompletionComponent';
import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';
import { FormAdvancedTextFieldInput } from '@/advanced-text-editor/components/FormAdvancedTextFieldInput';
import { ADVANCED_TEXT_EDITOR_EXTERNAL_DRAG_MIME_TYPE } from '@/advanced-text-editor/constants/AdvancedTextEditorExternalDragMimeType';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { isDialogOpenedComponentState } from '@/ui/layout/dialog/states/isDialogOpenedComponentState';
import { useFullScreenModal } from '@/ui/layout/fullscreen/hooks/useFullScreenModal';
import { NodeDimension } from '@/ui/utilities/dimensions/components/NodeDimension';

const StyledLayout = styled(NodeDimension)`
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  gap: ${themeCssVariables.spacing[1]};
  min-height: 0;
`;

const StyledHeader = styled.div<{ hasFieldChrome: boolean }>`
  align-items: center;
  display: grid;
  gap: ${themeCssVariables.spacing[1]};
  grid-auto-columns: max-content;
  grid-auto-flow: column;
  grid-template-columns: minmax(0, 1fr);
  min-height: ${themeCssVariables.spacing[6]};
  padding-right: ${({ hasFieldChrome }) =>
    hasFieldChrome ? '0' : themeCssVariables.spacing[3]};
`;

const StyledVariablePickerSlot = styled.div`
  height: ${themeCssVariables.spacing[9]};
  position: relative;
  width: ${themeCssVariables.spacing[9]};
`;

const StyledPanes = styled.div<{ view: EmailBodyView }>`
  display: grid;
  flex-grow: 1;
  gap: ${themeCssVariables.spacing[3]};
  grid-template-columns: ${({ view }) =>
    view === 'split' ? 'minmax(0, 1fr) minmax(0, 1fr)' : 'minmax(0, 1fr)'};
  min-height: 0;
`;

// Hidden rather than unmounted in preview, so the editor keeps its undo history and selection.
const StyledEditorPane = styled.div<{ isHidden: boolean }>`
  display: ${({ isHidden }) => (isHidden ? 'none' : 'flex')};
  flex-direction: column;
  min-height: 0;
  min-width: 0;
`;

const StyledCodePane = styled.div<{ hasBorder: boolean }>`
  border: ${({ hasBorder }) =>
    hasBorder ? `1px solid ${themeCssVariables.border.color.medium}` : 'none'};
  border-radius: ${themeCssVariables.border.radius.md};
  flex-grow: 1;
  min-height: 0;
  overflow: hidden;
`;

const StyledPreviewPane = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  min-width: 0;
  overflow: auto;
`;

const CODE_EDITOR_MIN_HEIGHT = 400;

type EmailBodyEditorProps = Pick<
  ComponentProps<typeof FormAdvancedTextFieldInput>,
  | 'label'
  | 'defaultValue'
  | 'onChange'
  | 'readonly'
  | 'placeholder'
  | 'VariablePicker'
  | 'onImageUpload'
  | 'profile'
  | 'EditorComponent'
  | 'minHeight'
  | 'enableFullScreen'
  | 'fullScreenBreadcrumbs'
> & {
  // A host that receives the active editor, like the campaign page, offers view and mode itself.
  onActiveEditorChange?: (activeEditor: ActiveEmailEditor | null) => void;
  previewDevice?: EmailPreviewDevice | null;
  HtmlVariableCompletion?: EmailHtmlVariableCompletionComponent;
};

export const EmailBodyEditor = ({
  defaultValue,
  onChange,
  profile,
  readonly = false,
  label,
  minHeight,
  VariablePicker,
  enableFullScreen,
  fullScreenBreadcrumbs,
  placeholder,
  onImageUpload,
  EditorComponent,
  onActiveEditorChange,
  previewDevice,
  HtmlVariableCompletion,
}: EmailBodyEditorProps) => {
  const { t } = useLingui();
  const instanceId = useId();
  const switchToHtmlDialogId = `email-body-switch-to-html-${instanceId}`;
  const discardHtmlDialogId = `email-body-discard-html-${instanceId}`;
  const codeModelPath = `email-body-${instanceId}.html`;
  const { openDialog } = useDialog();
  const store = useStore();
  const isMobile = useIsMobile();
  const { enqueueToast } = useToast();
  const { compileEmailDocumentHtmlOrThrow } = useCompileEmailDocumentHtml();

  const [body, setBody] = useState(defaultValue ?? '');
  const [mode, setMode] = useState<EmailDocumentMode>(() =>
    getEmailBodyMode(defaultValue),
  );
  const [view, setView] = useState<EmailBodyView>('edit');
  const [device, setDevice] = useState<EmailPreviewDevice>('desktop');
  const [layoutWidth, setLayoutWidth] = useState(0);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [inlineCodeEditor, setInlineCodeEditor] =
    useState<editor.IStandaloneCodeEditor>();
  const [inlineMonaco, setInlineMonaco] = useState<Monaco>();
  const [fullScreenCodeEditor, setFullScreenCodeEditor] =
    useState<editor.IStandaloneCodeEditor>();

  const isHosted = isDefined(onActiveEditorChange);
  const isModeSwitchOffered = profile.emailSurface === 'designed' && !readonly;
  const isHtmlEditable = mode.type === 'html' && !readonly;
  const isFullScreenOffered =
    isHtmlEditable && (enableFullScreen ?? profile.enableFullScreen);
  const isWideLayout =
    isFullScreen || layoutWidth >= EMAIL_BODY_WIDE_LAYOUT_MIN_WIDTH;
  const editorMinHeight = minHeight ?? profile.minHeight;
  const hasFieldChrome = profile.chrome === 'field';

  const shownView: EmailBodyView =
    mode.type === 'html' && readonly
      ? 'preview'
      : isHosted
        ? isDefined(previewDevice)
          ? 'preview'
          : 'edit'
        : view === 'split' && !isWideLayout
          ? 'edit'
          : view;
  const shownDevice = previewDevice ?? (isWideLayout ? device : 'desktop');

  const updateBody = (nextBody: string) => {
    setBody(nextBody);
    onChange?.(nextBody);
  };

  const updateHtml = (html = '') => {
    setMode({ type: 'html', html });
    updateBody(JSON.stringify(buildHtmlModeEmailDocument(html)));
  };

  const handleDiscardHtml = () => {
    setMode({ type: 'rich' });
    updateBody(EMPTY_EMAIL_BODY);
  };

  const getActiveCodeEditor = () =>
    isFullScreen ? fullScreenCodeEditor : inlineCodeEditor;

  const insertHtmlAtCursor = (text: string) => {
    const codeEditor = getActiveCodeEditor();
    const selection = codeEditor?.getSelection();

    if (!isDefined(codeEditor) || !isDefined(selection)) {
      return;
    }

    codeEditor.executeEdits('email-insertion', [
      { range: selection, text, forceMoveMarkers: true },
    ]);
    flushSync(() =>
      setView((currentView) =>
        currentView === 'preview' ? 'edit' : currentView,
      ),
    );
    codeEditor.focus();
  };

  // Handled before Monaco sees the drop: its own drop inserts text as a snippet, mangling {{variables}}.
  const moveCodeCursorToDragPoint = (event: DragEvent<HTMLDivElement>) => {
    if (
      !event.dataTransfer.types.includes(
        ADVANCED_TEXT_EDITOR_EXTERNAL_DRAG_MIME_TYPE,
      )
    ) {
      return false;
    }

    event.preventDefault();
    event.stopPropagation();

    const codeEditor = getActiveCodeEditor();
    const position = codeEditor?.getTargetAtClientPoint(
      event.clientX,
      event.clientY,
    )?.position;

    if (isDefined(codeEditor) && isDefined(position)) {
      codeEditor.setPosition(position);
      codeEditor.focus();
    }

    return true;
  };

  const handleCodePaneDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (moveCodeCursorToDragPoint(event)) {
      event.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleCodePaneDrop = (event: DragEvent<HTMLDivElement>) => {
    if (moveCodeCursorToDragPoint(event)) {
      insertHtmlAtCursor(
        event.dataTransfer.getData(
          ADVANCED_TEXT_EDITOR_EXTERNAL_DRAG_MIME_TYPE,
        ),
      );
    }
  };

  // Starts the cursor at the end of the body, so an insert before any click lands in the email.
  const handleInlineCodeEditorMount = (
    codeEditor: editor.IStandaloneCodeEditor,
    monaco: Monaco,
  ) => {
    const model = codeEditor.getModel();
    const bodyEndOffset = model
      ?.getValue()
      .toLowerCase()
      .lastIndexOf('</body>');

    if (isDefined(model) && isDefined(bodyEndOffset) && bodyEndOffset !== -1) {
      codeEditor.setPosition(model.getPositionAt(bodyEndOffset));
    }

    setInlineCodeEditor(codeEditor);
    setInlineMonaco(monaco);
  };

  const handleRichEditorReady = useCallback(
    (richEditor: Editor | null) =>
      onActiveEditorChange?.(
        isDefined(richEditor)
          ? {
              mode: 'rich',
              editor: richEditor,
              switchToHtml: isModeSwitchOffered
                ? () => openDialog(switchToHtmlDialogId)
                : undefined,
            }
          : null,
      ),
    [
      onActiveEditorChange,
      isModeSwitchOffered,
      openDialog,
      switchToHtmlDialogId,
    ],
  );

  // Re-registers on every render so the host always inserts with the current HTML.
  const handleCodePaneRef = (pane: HTMLDivElement | null) =>
    onActiveEditorChange?.(
      isDefined(pane) && mode.type === 'html'
        ? {
            mode: 'html',
            html: mode.html,
            insertAtCursor: insertHtmlAtCursor,
            discardHtml: isModeSwitchOffered
              ? () => openDialog(discardHtmlDialogId)
              : undefined,
          }
        : null,
    );

  // The dialog stays cancellable while the HTML compiles, and a cancelled switch must not land
  const isSwitchToHtmlDialogOpen = () =>
    store.get(
      isDialogOpenedComponentState.atomFamily({
        instanceId: switchToHtmlDialogId,
      }),
    );

  const handleSwitchToHtml = async () => {
    try {
      const html = await compileEmailDocumentHtmlOrThrow(
        isNonEmptyString(body) ? body : EMPTY_EMAIL_BODY,
      );

      if (!isSwitchToHtmlDialogOpen()) {
        return;
      }

      setView(isWideLayout ? 'split' : 'edit');
      updateHtml(html);
    } catch (error) {
      if (isSwitchToHtmlDialogOpen()) {
        enqueueToast(getToastOptionsFromError({ error }));
      }
    }
  };

  const optionsMenuSections: ReactNode[] = isHosted
    ? []
    : [
        !readonly && (
          <EmailBodyViewMenuSection
            view={shownView}
            onViewChange={setView}
            mode={mode.type}
            isWideLayout={isWideLayout}
          />
        ),
        isWideLayout && shownView !== 'edit' && (
          <EmailBodyDeviceMenuSection
            device={device}
            onDeviceChange={setDevice}
          />
        ),
        isModeSwitchOffered && (
          <EmailBodyModeMenuSection
            mode={mode.type}
            onSwitchToHtml={() => openDialog(switchToHtmlDialogId)}
            onDiscardHtml={() => openDialog(discardHtmlDialogId)}
          />
        ),
      ].filter((section) => section !== false);

  const optionsMenu = <EmailBodyOptionsMenu sections={optionsMenuSections} />;

  // A host keeps its preview open, so an insert would land in the hidden editor.
  const isVariablePickerOffered =
    isHtmlEditable && !(isHosted && shownView === 'preview');

  const variablePicker =
    isVariablePickerOffered && isDefined(VariablePicker) ? (
      <StyledVariablePickerSlot>
        <VariablePicker
          instanceId={instanceId}
          multiline
          onVariableSelect={insertHtmlAtCursor}
        />
      </StyledVariablePickerSlot>
    ) : null;

  const { renderFullScreenModal } = useFullScreenModal({
    links: fullScreenBreadcrumbs ?? [{ children: t`HTML email` }],
    onClose: () => setIsFullScreen(false),
    hasClosePageButton: !isMobile,
    actions: (
      <>
        {optionsMenu}
        {variablePicker}
      </>
    ),
  });

  const renderEditor = (isInFullScreen: boolean) => {
    if (mode.type === 'rich') {
      return (
        <FormAdvancedTextFieldInput
          aria-label={label}
          placeholder={placeholder}
          onImageUpload={onImageUpload}
          EditorComponent={EditorComponent}
          onEditorReady={handleRichEditorReady}
          defaultValue={body}
          onChange={updateBody}
          profile={profile}
          readonly={readonly}
          minHeight={minHeight}
          // A host inserts rich content from its own panel, so its picker only serves the HTML.
          VariablePicker={isHosted ? undefined : VariablePicker}
          enableFullScreen={enableFullScreen}
          fullScreenBreadcrumbs={fullScreenBreadcrumbs}
        />
      );
    }

    if (readonly) {
      return null;
    }

    const isFillingCodePane = isInFullScreen || !hasFieldChrome;

    return (
      <StyledCodePane
        ref={isInFullScreen ? undefined : handleCodePaneRef}
        hasBorder={hasFieldChrome || isInFullScreen}
        onDragOverCapture={handleCodePaneDragOver}
        onDropCapture={handleCodePaneDrop}
      >
        <CodeEditor
          variant="borderless"
          language="html"
          // Both editors share one model by path, so full screen keeps the text and undo history.
          path={codeModelPath}
          keepCurrentModel={isInFullScreen}
          value={mode.html}
          height={
            isFillingCodePane
              ? '100%'
              : Math.max(editorMinHeight, CODE_EDITOR_MIN_HEIGHT)
          }
          resizable={!isFillingCodePane}
          options={{ wordWrap: 'on', minimap: { enabled: false }, tabSize: 2 }}
          onMount={
            isInFullScreen
              ? setFullScreenCodeEditor
              : handleInlineCodeEditorMount
          }
          onChange={updateHtml}
        />
        {!isInFullScreen &&
          isDefined(HtmlVariableCompletion) &&
          isDefined(inlineCodeEditor) &&
          isDefined(inlineMonaco) && (
            <HtmlVariableCompletion
              codeEditor={inlineCodeEditor}
              monaco={inlineMonaco}
            />
          )}
      </StyledCodePane>
    );
  };

  const renderPanes = (isInFullScreen: boolean) => {
    // Behind the full screen only the code stays mounted, so the preview isn't compiled twice.
    const paneView = isFullScreen && !isInFullScreen ? 'edit' : shownView;

    return (
      <StyledPanes view={paneView}>
        <StyledEditorPane isHidden={paneView === 'preview'}>
          {renderEditor(isInFullScreen)}
        </StyledEditorPane>
        {paneView !== 'edit' && (
          <StyledPreviewPane>
            <EmailDocumentPreview
              body={body}
              minHeight={editorMinHeight}
              device={shownDevice}
            />
          </StyledPreviewPane>
        )}
      </StyledPanes>
    );
  };

  const isHeaderShown =
    isDefined(label) ||
    optionsMenuSections.length > 0 ||
    isFullScreenOffered ||
    isDefined(variablePicker);

  return (
    <>
      <StyledLayout onDimensionChange={({ width }) => setLayoutWidth(width)}>
        {isHeaderShown && (
          <StyledHeader hasFieldChrome={hasFieldChrome}>
            <Field.Root>
              {isDefined(label) && <Field.Label>{label}</Field.Label>}
            </Field.Root>
            {!isFullScreen && optionsMenu}
            {isFullScreenOffered && !isFullScreen && (
              <LightIconButton
                size="sm"
                emphasis="subtle"
                aria-label={t`Expand to full screen`}
                onClick={() => {
                  setView('split');
                  setIsFullScreen(true);
                }}
              >
                <IconMaximize />
              </LightIconButton>
            )}
            {!isFullScreen && variablePicker}
          </StyledHeader>
        )}
        {renderPanes(false)}
      </StyledLayout>
      {isFullScreenOffered &&
        renderFullScreenModal(
          <div data-globally-prevent-click-outside="true">
            {renderPanes(true)}
          </div>,
          isFullScreen,
        )}
      {isModeSwitchOffered && (
        <>
          <ConfirmationDialog
            dialogId={switchToHtmlDialogId}
            title={t`Switch to HTML?`}
            subtitle={t`The email becomes one HTML document that you edit as code, starting from what it looks like now. You can't switch back to the visual editor; you can only discard the HTML and start over.`}
            confirmButtonText={t`Switch to HTML`}
            confirmButtonColor="accent"
            shouldWaitForConfirmBeforeClosing
            onConfirmClick={handleSwitchToHtml}
          />
          <ConfirmationDialog
            dialogId={discardHtmlDialogId}
            title={t`Discard HTML?`}
            subtitle={t`The HTML is deleted and the email starts again empty in the visual editor.`}
            confirmButtonText={t`Discard HTML`}
            onConfirmClick={handleDiscardHtml}
          />
        </>
      )}
    </>
  );
};
