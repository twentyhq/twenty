import { SettingsLogicFunctionTriggerPayloadFormat } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerPayloadFormat';
import { buildHttpPayload } from '@/settings/logic-functions/utils/getTriggerSamplePayload';
import { type TriggerRouteSettings } from '@/triggers/types/TriggerSettings';
import { Select } from '@/ui/input/components/Select';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { HTTPMethod } from 'twenty-shared/types';
import {
  IconCopy,
  IconHttpDelete,
  IconHttpGet,
  IconHttpPatch,
  IconHttpPost,
  IconHttpPut,
  type IconComponent,
} from 'twenty-ui/icon';
import { Switch } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useGetLogicFunctionHttpUrl } from '@/logic-functions/hooks/useGetLogicFunctionHttpUrl';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

const HTTP_METHOD_OPTIONS: Array<{
  label: string;
  value: string;
  Icon: IconComponent;
}> = [
  { label: 'GET', value: HTTPMethod.GET, Icon: IconHttpGet },
  { label: 'POST', value: HTTPMethod.POST, Icon: IconHttpPost },
  { label: 'PUT', value: HTTPMethod.PUT, Icon: IconHttpPut },
  { label: 'PATCH', value: HTTPMethod.PATCH, Icon: IconHttpPatch },
  { label: 'DELETE', value: HTTPMethod.DELETE, Icon: IconHttpDelete },
];

const StyledFields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledAuthRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
`;

const StyledAuthLabel = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
`;

type SettingsLogicFunctionHttpTriggerFieldsProps = {
  triggerId: string;
  settings: TriggerRouteSettings;
  onChange: (settings: TriggerRouteSettings) => void;
  readonly: boolean;
};

export const SettingsLogicFunctionHttpTriggerFields = ({
  triggerId,
  settings,
  onChange,
  readonly,
}: SettingsLogicFunctionHttpTriggerFieldsProps) => {
  const { t } = useLingui();
  const { copyToClipboard } = useCopyToClipboard();
  const { getLogicFunctionHttpUrl } = useGetLogicFunctionHttpUrl();

  const path = settings.path ?? '';
  const httpMethod = settings.httpMethods.at(0) ?? HTTPMethod.POST;
  const fullUrl = getLogicFunctionHttpUrl(path);

  return (
    <StyledFields>
      <Select
        dropdownId={`logic-function-http-trigger-method-${triggerId}`}
        label={t`Method`}
        fullWidth
        disabled={readonly}
        value={httpMethod}
        options={HTTP_METHOD_OPTIONS}
        onChange={(newMethod) =>
          onChange({ ...settings, httpMethods: [newMethod] })
        }
        dropdownSideOffset={4}
        dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
      />
      <SettingsTextInput
        instanceId={`logic-function-http-trigger-path-${triggerId}`}
        label={t`Path`}
        placeholder="/my-route"
        value={path}
        onChange={(newPath: string) => onChange({ ...settings, path: newPath })}
        readOnly={readonly}
        fullWidth
      />
      <SettingsTextInput
        instanceId={`logic-function-http-trigger-url-${triggerId}`}
        label={t`Live URL`}
        value={fullUrl}
        onChange={() => {}}
        readOnly
        fullWidth
        RightIcon={IconCopy}
        onRightIconClick={() =>
          copyToClipboard(fullUrl, t`URL copied to clipboard`)
        }
      />
      <StyledAuthRow>
        <Switch
          aria-label={t`Require authentication`}
          checked={settings.isAuthRequired}
          onCheckedChange={(isAuthRequired) =>
            onChange({ ...settings, isAuthRequired })
          }
          disabled={readonly}
          size="sm"
        />
        <StyledAuthLabel>{t`Require authentication`}</StyledAuthLabel>
      </StyledAuthRow>
      <SettingsLogicFunctionTriggerPayloadFormat
        payload={buildHttpPayload(settings)}
        hint={
          httpMethod === HTTPMethod.GET
            ? t`Your handler receives this object. The body is empty because GET requests carry no payload.`
            : t`Your handler receives this object. The body holds the parsed JSON sent by the client.`
        }
      />
    </StyledFields>
  );
};
