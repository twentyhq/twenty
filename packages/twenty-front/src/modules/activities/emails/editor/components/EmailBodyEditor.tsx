import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { type ComponentProps, useId, useState } from 'react';
import {
  buildHtmlModeEmailDocument,
  EMAIL_DOCUMENT_SURFACES,
  EMPTY_EMAIL_DOCUMENT,
  isDefined,
} from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { EmailBodyOptionsMenu } from '@/activities/emails/editor/components/EmailBodyOptionsMenu';
import { EmailHtmlModeEditor } from '@/activities/emails/editor/components/EmailHtmlModeEditor';
import { useCompileEmailDocumentHtml } from '@/activities/emails/editor/hooks/useCompileEmailDocumentHtml';
import { getEmailBodyMode } from '@/activities/emails/editor/utils/getEmailBodyMode';
import { type EmailHtmlModeView } from '@/activities/emails/types/EmailHtmlModeView';
import { FormAdvancedTextFieldInput } from '@/advanced-text-editor/components/FormAdvancedTextFieldInput';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { isDialogOpenedComponentState } from '@/ui/layout/dialog/states/isDialogOpenedComponentState';

const EMPTY_EMAIL_BODY = JSON.stringify(EMPTY_EMAIL_DOCUMENT);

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
  | 'onEditorReady'
> & {
  HtmlModeVariablePicker?: VariablePickerComponent;
};

export const EmailBodyEditor = ({
  defaultValue,
  onChange,
  profile,
  readonly = false,
  label,
  minHeight,
  VariablePicker,
  HtmlModeVariablePicker = VariablePicker,
  enableFullScreen,
  fullScreenBreadcrumbs,
  placeholder,
  onImageUpload,
  EditorComponent,
  onEditorReady,
}: EmailBodyEditorProps) => {
  const { t } = useLingui();
  const instanceId = useId();
  const switchToHtmlDialogId = `email-body-switch-to-html-${instanceId}`;
  const discardHtmlDialogId = `email-body-discard-html-${instanceId}`;
  const { openDialog } = useDialog();
  const store = useStore();
  const { enqueueToast } = useToast();
  const { compileEmailDocumentHtml } = useCompileEmailDocumentHtml();

  const [body, setBody] = useState(defaultValue ?? '');
  const [richEditorSession, setRichEditorSession] = useState({
    key: 0,
    initialBody: defaultValue,
  });
  const [htmlModeInitialView, setHtmlModeInitialView] =
    useState<EmailHtmlModeView>('preview');

  const mode = getEmailBodyMode(body);
  const isHtmlModeAllowed =
    isDefined(profile.emailSurface) &&
    EMAIL_DOCUMENT_SURFACES[profile.emailSurface].isHtmlModeAllowed;
  const hasFieldChrome = profile.chrome === 'field';
  const editorMinHeight = minHeight ?? profile.minHeight;

  const updateBody = (nextBody: string) => {
    setBody(nextBody);
    onChange?.(nextBody);
  };

  const updateHtml = (html: string) =>
    updateBody(JSON.stringify(buildHtmlModeEmailDocument(html)));

  // The dialog stays cancellable while the HTML compiles, and a cancelled switch must not land
  const isSwitchToHtmlDialogOpen = () =>
    store.get(
      isDialogOpenedComponentState.atomFamily({
        instanceId: switchToHtmlDialogId,
      }),
    );

  const handleSwitchToHtml = async () => {
    try {
      const html = await compileEmailDocumentHtml(
        isNonEmptyString(body) ? body : EMPTY_EMAIL_BODY,
      );

      if (!isSwitchToHtmlDialogOpen()) {
        return;
      }

      setHtmlModeInitialView('code');
      updateHtml(html);
    } catch (error) {
      if (isSwitchToHtmlDialogOpen()) {
        enqueueToast(getToastOptionsFromError({ error }));
      }
    }
  };

  const handleDiscardHtml = () => {
    setRichEditorSession((session) => ({
      key: session.key + 1,
      initialBody: EMPTY_EMAIL_BODY,
    }));
    updateBody(EMPTY_EMAIL_BODY);
  };

  const optionsMenu =
    isHtmlModeAllowed && !readonly ? (
      <EmailBodyOptionsMenu
        mode={mode.type}
        onSwitchToHtml={() => openDialog(switchToHtmlDialogId)}
        onDiscardHtml={() => openDialog(discardHtmlDialogId)}
      />
    ) : undefined;

  return (
    <>
      {mode.type === 'html' ? (
        <EmailHtmlModeEditor
          html={mode.html}
          onHtmlChange={updateHtml}
          readonly={readonly}
          label={label}
          hasFieldChrome={hasFieldChrome}
          minHeight={editorMinHeight}
          initialView={htmlModeInitialView}
          VariablePicker={HtmlModeVariablePicker}
          actions={optionsMenu}
          enableFullScreen={enableFullScreen ?? profile.enableFullScreen}
          fullScreenBreadcrumbs={fullScreenBreadcrumbs}
        />
      ) : (
        <FormAdvancedTextFieldInput
          key={richEditorSession.key}
          placeholder={placeholder}
          onImageUpload={onImageUpload}
          EditorComponent={EditorComponent}
          onEditorReady={onEditorReady}
          defaultValue={richEditorSession.initialBody}
          onChange={updateBody}
          profile={profile}
          readonly={readonly}
          label={label}
          minHeight={minHeight}
          VariablePicker={VariablePicker}
          actions={optionsMenu}
          enableFullScreen={enableFullScreen}
          fullScreenBreadcrumbs={fullScreenBreadcrumbs}
        />
      )}
      {isDefined(optionsMenu) && (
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
