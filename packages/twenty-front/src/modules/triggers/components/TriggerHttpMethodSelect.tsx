import { useLingui } from '@lingui/react/macro';
import { type HTTPMethod } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { TRIGGER_HTTP_METHOD_ICONS } from '@/triggers/constants/TriggerHttpMethodIcons';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';

type TriggerHttpMethodSelectProps<TMethod extends `${HTTPMethod}`> = {
  dropdownId: string;
  availableMethods: TMethod[];
  httpMethods: string[];
  onHttpMethodChange: (httpMethod: TMethod) => void;
  isReadOnly: boolean;
};

export const TriggerHttpMethodSelect = <TMethod extends `${HTTPMethod}`>({
  dropdownId,
  availableMethods,
  httpMethods,
  onHttpMethodChange,
  isReadOnly,
}: TriggerHttpMethodSelectProps<TMethod>) => {
  const { t } = useLingui();
  const savedMethods = httpMethods.join(', ');

  const methodOptions = availableMethods.map((method) => ({
    label: method,
    value: String(method),
    Icon: TRIGGER_HTTP_METHOD_ICONS[method],
  }));

  // An app can answer several methods with one trigger, which this select shows but does not build
  const savedMethodsOptions =
    httpMethods.length > 1
      ? [{ label: savedMethods, value: savedMethods }]
      : [];

  const handleChange = (value: string) => {
    const selectedMethod = availableMethods.find((method) => method === value);

    if (isDefined(selectedMethod)) {
      onHttpMethodChange(selectedMethod);
    }
  };

  return (
    <Select
      dropdownId={dropdownId}
      label={t`HTTP method`}
      fullWidth
      disabled={isReadOnly}
      value={savedMethods}
      options={[...methodOptions, ...savedMethodsOptions]}
      onChange={handleChange}
      dropdownSideOffset={4}
      dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
    />
  );
};
