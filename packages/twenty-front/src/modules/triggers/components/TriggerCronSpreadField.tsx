import { useLingui } from '@lingui/react/macro';
import { isNumber } from '@sniptt/guards';
import { useState } from 'react';
import {
  CRON_TRIGGER_MAX_SPREAD_MS,
  CRON_TRIGGER_MIN_SPREAD_MS,
  isValidCronTriggerSpreadMs,
} from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';

import { FormNumberFieldInput } from '@/object-record/record-field/ui/form-types/components/FormNumberFieldInput';

const MILLISECONDS_PER_MINUTE = 60_000;

type TriggerCronSpreadFieldProps = {
  spreadMs: number | null;
  onSpreadMsChange: (spreadMs: number | null) => void;
  isReadOnly: boolean;
};

export const TriggerCronSpreadField = ({
  spreadMs,
  onSpreadMsChange,
  isReadOnly,
}: TriggerCronSpreadFieldProps) => {
  const { t } = useLingui();
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  if (isReadOnly && !isDefined(spreadMs)) {
    return null;
  }

  const handleChange = (minutes: number | string | null) => {
    if (!isDefined(minutes)) {
      setErrorMessage(undefined);
      onSpreadMsChange(null);
      return;
    }

    const nextSpreadMs = isNumber(minutes)
      ? minutes * MILLISECONDS_PER_MINUTE
      : undefined;

    if (!isDefined(nextSpreadMs) || !isValidCronTriggerSpreadMs(nextSpreadMs)) {
      const minimum = CRON_TRIGGER_MIN_SPREAD_MS / MILLISECONDS_PER_MINUTE;
      const maximum = CRON_TRIGGER_MAX_SPREAD_MS / MILLISECONDS_PER_MINUTE;

      setErrorMessage(t`Enter between ${minimum} and ${maximum} minutes`);
      return;
    }

    setErrorMessage(undefined);
    onSpreadMsChange(nextSpreadMs);
  };

  return (
    <FormNumberFieldInput
      label={t`Spread over minutes (Optional)`}
      placeholder={t`No spread`}
      hint={t`Delays the runs by a fixed time within this window, so that every workspace does not start at once`}
      defaultValue={
        isDefined(spreadMs) ? spreadMs / MILLISECONDS_PER_MINUTE : undefined
      }
      error={errorMessage}
      onChange={handleChange}
      readonly={isReadOnly}
    />
  );
};
