import { SettingsLogicFunctionTriggerSection } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerSection';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { useLingui } from '@lingui/react/macro';
import { IconCopy } from 'twenty-ui/icon';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

type SettingsLogicFunctionServerRouteTriggerSectionProps = {
  serverRouteUrl: string;
};

// Server routes are declared by the app manifest and served by the Twenty
// server itself, so they are always read-only here.
export const SettingsLogicFunctionServerRouteTriggerSection = ({
  serverRouteUrl,
}: SettingsLogicFunctionServerRouteTriggerSectionProps) => {
  const { t } = useLingui();
  const { copyToClipboard } = useCopyToClipboard();

  return (
    <SettingsLogicFunctionTriggerSection
      title={t`Server route`}
      description={t`Triggers the function with an HTTP request on the Twenty server, shared by every workspace that installs the app`}
      enabled
      onEnabledChange={() => {}}
      readonly
    >
      <SettingsTextInput
        instanceId="logic-function-server-route-trigger-url"
        label={t`Server URL`}
        value={serverRouteUrl}
        onChange={() => {}}
        readOnly
        fullWidth
        RightIcon={IconCopy}
        onRightIconClick={() =>
          copyToClipboard(serverRouteUrl, t`URL copied to clipboard`)
        }
      />
    </SettingsLogicFunctionTriggerSection>
  );
};
