import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { type Editor } from '@tiptap/core';
import { type ComponentProps, useCallback, useId, useState } from 'react';
import {
  buildHtmlModeEmailDocument,
  EMAIL_DOCUMENT_SURFACES,
  type EmailDocumentMode,
  isDefined,
} from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { EmailBodyDeviceMenuSection } from '@/activities/emails/editor/components/EmailBodyDeviceMenuSection';
import { EmailBodyModeMenuSection } from '@/activities/emails/editor/components/EmailBodyModeMenuSection';
import { EmailBodyOptionsMenu } from '@/activities/emails/editor/components/EmailBodyOptionsMenu';
import { EmailBodyViewMenuSection } from '@/activities/emails/editor/components/EmailBodyViewMenuSection';
import { EmailDocumentPreview } from '@/activities/emails/editor/components/EmailDocumentPreview';
import { EmailHtmlModeEditor } from '@/activities/emails/editor/components/EmailHtmlModeEditor';
import { EMAIL_BODY_WIDE_LAYOUT_MIN_WIDTH } from '@/activities/emails/editor/constants/EmailBodyWideLayoutMinWidth';
import { EMPTY_EMAIL_BODY } from '@/activities/emails/editor/constants/EmptyEmailBody';
import { useCompileEmailDocumentHtml } from '@/activities/emails/editor/hooks/useCompileEmailDocumentHtml';
import { getEmailBodyMode } from '@/activities/emails/editor/utils/getEmailBodyMode';
import { type ActiveEmailEditor } from '@/activities/emails/types/ActiveEmailEditor';
import { type EmailBodyView } from '@/activities/emails/types/EmailBodyView';
import { type EmailHtmlInsertionTarget } from '@/activities/emails/types/EmailHtmlInsertionTarget';
import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';
import { FormAdvancedTextFieldInput } from '@/advanced-text-editor/components/FormAdvancedTextFieldInput';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { isDialogOpenedComponentState } from '@/ui/layout/dialog/states/isDialogOpenedComponentState';
import { NodeDimension } from '@/ui/utilities/dimensions/components/NodeDimension';

const StyledLayout = styled(NodeDimension)`
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  min-height: 0;
`;

const StyledRichToolbar = styled.div`
  align-items: center;
  display: flex;
  justify-content: flex-end;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const StyledRichPanes = styled.div<{ view: EmailBodyView }>`
  display: grid;
  flex-grow: 1;
  gap: ${themeCssVariables.spacing[3]};
  grid-template-columns: ${({ view }) =>
    view === 'split' ? 'minmax(0, 1fr) minmax(0, 1fr)' : 'minmax(0, 1fr)'};
  min-height: 0;
`;

// Hidden rather than unmounted in preview, so the editor keeps its undo history and selection.
const StyledRichEditorPane = styled.div<{ isHidden: boolean }>`
  display: ${({ isHidden }) => (isHidden ? 'none' : 'flex')};
  flex-direction: column;
  min-height: 0;
  min-width: 0;
`;

const StyledRichPreviewPane = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  min-width: 0;
  overflow: hidden;
`;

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
}: EmailBodyEditorProps) => {
  const { t } = useLingui();
  const instanceId = useId();
  const switchToHtmlDialogId = `email-body-switch-to-html-${instanceId}`;
  const discardHtmlDialogId = `email-body-discard-html-${instanceId}`;
  const { openDialog } = useDialog();
  const store = useStore();
  const { enqueueToast } = useToast();
  const { compileEmailDocumentHtmlOrThrow } = useCompileEmailDocumentHtml();

  const [body, setBody] = useState(defaultValue ?? '');
  const [mode, setMode] = useState<EmailDocumentMode>(() =>
    getEmailBodyMode(defaultValue),
  );
  const [htmlModeInitialView, setHtmlModeInitialView] =
    useState<EmailBodyView>('preview');
  const [richView, setRichView] = useState<EmailBodyView>('edit');
  const [device, setDevice] = useState<EmailPreviewDevice>('desktop');
  const [layoutWidth, setLayoutWidth] = useState(0);

  const isHtmlModeAllowed =
    isDefined(profile.emailSurface) &&
    EMAIL_DOCUMENT_SURFACES[profile.emailSurface].isHtmlModeAllowed;
  const hasFieldChrome = profile.chrome === 'field';
  const editorMinHeight = minHeight ?? profile.minHeight;
  const isWideLayout = layoutWidth >= EMAIL_BODY_WIDE_LAYOUT_MIN_WIDTH;
  const areControlsHosted = isDefined(onActiveEditorChange);
  const isModeSwitchOffered = isHtmlModeAllowed && !readonly;
  // The rich canvas is already what you see; a preview only adds room to compare or a phone width.
  const isRichViewControlShown =
    isWideLayout && !readonly && !areControlsHosted;
  const hostedView: EmailBodyView | undefined = areControlsHosted
    ? isDefined(previewDevice)
      ? 'preview'
      : 'edit'
    : undefined;
  const shownRichView = isRichViewControlShown
    ? richView
    : (hostedView ?? 'edit');
  const shownDevice = previewDevice ?? device;

  const handleRichEditorReady = useCallback(
    (editor: Editor | null) =>
      onActiveEditorChange?.(
        isDefined(editor)
          ? {
              mode: 'rich',
              editor,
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

  const handleHtmlInsertionTargetChange = (
    insertionTarget: EmailHtmlInsertionTarget | null,
  ) =>
    onActiveEditorChange?.(
      isDefined(insertionTarget)
        ? {
            mode: 'html',
            ...insertionTarget,
            discardHtml: isModeSwitchOffered
              ? () => openDialog(discardHtmlDialogId)
              : undefined,
          }
        : null,
    );

  const updateBody = (nextBody: string) => {
    setBody(nextBody);
    onChange?.(nextBody);
  };

  const updateHtml = (html: string) => {
    setMode({ type: 'html', html });
    onChange?.(JSON.stringify(buildHtmlModeEmailDocument(html)));
  };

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

      setHtmlModeInitialView(isWideLayout ? 'split' : 'edit');
      updateHtml(html);
    } catch (error) {
      if (isSwitchToHtmlDialogOpen()) {
        enqueueToast(getToastOptionsFromError({ error }));
      }
    }
  };

  const handleDiscardHtml = () => {
    setMode({ type: 'rich' });
    updateBody(EMPTY_EMAIL_BODY);
  };

  const modeMenuSection =
    isModeSwitchOffered && !areControlsHosted ? (
      <EmailBodyModeMenuSection
        mode={mode.type}
        onSwitchToHtml={() => openDialog(switchToHtmlDialogId)}
        onDiscardHtml={() => openDialog(discardHtmlDialogId)}
      />
    ) : undefined;

  const richEditor = (
    <FormAdvancedTextFieldInput
      placeholder={placeholder}
      onImageUpload={onImageUpload}
      EditorComponent={EditorComponent}
      onEditorReady={handleRichEditorReady}
      defaultValue={body}
      onChange={updateBody}
      profile={profile}
      readonly={readonly}
      label={label}
      minHeight={minHeight}
      VariablePicker={VariablePicker}
      actions={
        isRichViewControlShown ? undefined : (
          <EmailBodyOptionsMenu sections={[modeMenuSection]} />
        )
      }
      enableFullScreen={enableFullScreen}
      fullScreenBreadcrumbs={fullScreenBreadcrumbs}
    />
  );

  const richModeContent = (
    <>
      {isRichViewControlShown && (
        <StyledRichToolbar>
          <EmailBodyOptionsMenu
            sections={[
              <EmailBodyViewMenuSection
                view={richView}
                onViewChange={setRichView}
                editView="rich"
                isWideLayout
              />,
              richView !== 'edit' && (
                <EmailBodyDeviceMenuSection
                  device={device}
                  onDeviceChange={setDevice}
                />
              ),
              modeMenuSection,
            ]}
          />
        </StyledRichToolbar>
      )}
      <StyledRichPanes view={shownRichView}>
        <StyledRichEditorPane isHidden={shownRichView === 'preview'}>
          {richEditor}
        </StyledRichEditorPane>
        {shownRichView !== 'edit' && (
          <StyledRichPreviewPane>
            <EmailDocumentPreview
              body={body}
              minHeight={editorMinHeight}
              device={shownDevice}
            />
          </StyledRichPreviewPane>
        )}
      </StyledRichPanes>
    </>
  );

  return (
    <>
      <StyledLayout onDimensionChange={({ width }) => setLayoutWidth(width)}>
        {mode.type === 'html' ? (
          <EmailHtmlModeEditor
            html={mode.html}
            onHtmlChange={updateHtml}
            readonly={readonly}
            label={label}
            hasFieldChrome={hasFieldChrome}
            minHeight={editorMinHeight}
            initialView={htmlModeInitialView}
            isWideLayout={isWideLayout}
            device={shownDevice}
            onDeviceChange={setDevice}
            VariablePicker={VariablePicker}
            modeMenuSection={modeMenuSection}
            hostedView={hostedView}
            enableFullScreen={enableFullScreen ?? profile.enableFullScreen}
            fullScreenBreadcrumbs={fullScreenBreadcrumbs}
            onInsertionTargetChange={handleHtmlInsertionTargetChange}
          />
        ) : (
          richModeContent
        )}
      </StyledLayout>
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
