import { useState } from 'react';

import { useAutosaveApplicationVariable } from 'src/front-components/hooks/use-autosave-application-variable';
import { getApplicationVariableValue } from 'src/front-components/utils/get-application-variable-value.util';
import { parseBooleanApplicationVariableValue } from 'src/logic-functions/utils/parse-boolean-application-variable-value.util';

export const useMemberBooleanSetting = ({
  variableKey,
  defaultValue,
}: {
  variableKey: string;
  defaultValue: boolean;
}) => {
  const parseValue = (rawValue: string) =>
    parseBooleanApplicationVariableValue({ rawValue, defaultValue });
  const [isSavedEnabled, setIsSavedEnabled] = useState(() =>
    parseValue(getApplicationVariableValue(variableKey)),
  );
  const [isEnabled, setIsEnabled] = useState(isSavedEnabled);
  const { saveImmediately } = useAutosaveApplicationVariable({
    variableKey,
    scope: 'USER',
    onSaveSuccess: (savedValue) => setIsSavedEnabled(parseValue(savedValue)),
    onSaveError: () => setIsEnabled(isSavedEnabled),
  });

  const handleChange = (checked: boolean) => {
    setIsEnabled(checked);
    saveImmediately(checked ? 'true' : 'false');
  };

  return { isEnabled, handleChange };
};
