import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { HTTPMethod } from 'twenty-shared/types';

import { useGetLogicFunctionHttpUrl } from '@/logic-functions/hooks/useGetLogicFunctionHttpUrl';
import { TriggerHttpMethodSelect } from '@/triggers/components/TriggerHttpMethodSelect';
import { TriggerLiveUrlField } from '@/triggers/components/TriggerLiveUrlField';
import { TriggerSwitchField } from '@/triggers/components/TriggerSwitchField';
import { type TriggerRouteSettings } from '@/triggers/types/TriggerSettings';
import { TextInput } from '@/ui/input/components/TextInput';

type TriggerRouteFormProps = {
  triggerId: string;
  settings: TriggerRouteSettings;
  onSettingsChange: (nextSettings: TriggerRouteSettings) => void;
  isReadOnly: boolean;
};

export const TriggerRouteForm = ({
  triggerId,
  settings,
  onSettingsChange,
  isReadOnly,
}: TriggerRouteFormProps) => {
  const { t } = useLingui();
  const { getLogicFunctionHttpUrl } = useGetLogicFunctionHttpUrl();
  const path = settings.path ?? '';

  return (
    <>
      <TriggerLiveUrlField url={getLogicFunctionHttpUrl(path)} />
      <TriggerHttpMethodSelect
        dropdownId={`trigger-http-method-${triggerId}`}
        availableMethods={Object.values(HTTPMethod)}
        httpMethods={settings.httpMethods}
        onHttpMethodChange={(httpMethod) =>
          onSettingsChange({ ...settings, httpMethods: [httpMethod] })
        }
        isReadOnly={isReadOnly}
      />
      <TextInput
        label={t`Path`}
        placeholder="/my-route"
        value={path}
        error={isNonEmptyString(path.trim()) ? undefined : t`Enter a path`}
        onChange={(nextPath) =>
          onSettingsChange({ ...settings, path: nextPath })
        }
        disabled={isReadOnly}
        fullWidth
      />
      <TriggerSwitchField
        label={t`Require authentication`}
        isChecked={settings.isAuthRequired}
        onCheckedChange={(isAuthRequired) =>
          onSettingsChange({ ...settings, isAuthRequired })
        }
        isReadOnly={isReadOnly}
      />
    </>
  );
};
