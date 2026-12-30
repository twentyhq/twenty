import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString, isNumber } from '@sniptt/guards';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { FormNumberFieldInput } from '@/object-record/record-field/ui/form-types/components/FormNumberFieldInput';
import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { CronExpressionHelperLazy } from '@/triggers/components/CronExpressionHelperLazy';
import { TRIGGER_SCHEDULE_TYPE_OPTIONS } from '@/triggers/constants/TriggerScheduleTypeOptions';
import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { getDefaultTriggerSchedule } from '@/triggers/utils/getDefaultTriggerSchedule';
import { getTriggerScheduleDescription } from '@/triggers/utils/getTriggerScheduleDescription';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type ScheduleField = 'pattern' | 'day' | 'hour' | 'minute';

type TriggerScheduleFieldsProps = {
  triggerSchedule: TriggerSchedule;
  onTriggerScheduleChange: (triggerSchedule: TriggerSchedule) => void;
  isReadOnly: boolean;
};

export const TriggerScheduleFields = ({
  triggerSchedule,
  onTriggerScheduleChange,
  isReadOnly,
}: TriggerScheduleFieldsProps) => {
  const { t } = useLingui();
  const [errorMessages, setErrorMessages] = useState<
    Partial<Record<ScheduleField, string>>
  >({});
  const [errorMessagesVisible, setErrorMessagesVisible] = useState(false);
  const dateLocale = useAtomStateValue(dateLocaleState);

  const hasError = Object.values(errorMessages).some(isDefined);

  const getVisibleError = (field: ScheduleField) =>
    errorMessagesVisible ? errorMessages[field] : undefined;

  const setFieldError = ({
    field,
    message,
  }: {
    field: ScheduleField;
    message: string | undefined;
  }) =>
    setErrorMessages((previousErrorMessages) => ({
      ...previousErrorMessages,
      [field]: message,
    }));

  const handleBlur = () => setErrorMessagesVisible(true);

  const handleTypeChange = (newType: string | null) => {
    const newTypeOption = TRIGGER_SCHEDULE_TYPE_OPTIONS.find(
      ({ value }) => value === newType,
    );

    if (isReadOnly || !isDefined(newTypeOption)) {
      return;
    }

    setErrorMessages({});
    setErrorMessagesVisible(false);
    onTriggerScheduleChange(getDefaultTriggerSchedule(newTypeOption.value));
  };

  const handlePatternChange = async (newPattern: string) => {
    if (isReadOnly) {
      return;
    }

    const { CronExpressionParser } = await import('cron-parser');

    try {
      CronExpressionParser.parse(newPattern);
    } catch (error) {
      const unknownError = t`Unknown error`;
      const errorMessage =
        error instanceof Error ? error.message : unknownError;

      setFieldError({
        field: 'pattern',
        message: t`Invalid cron pattern: ${errorMessage}`,
      });
      return;
    }

    setFieldError({ field: 'pattern', message: undefined });
    onTriggerScheduleChange({ type: 'CUSTOM', pattern: newPattern });
  };

  const buildNumberChangeHandler =
    ({
      field,
      getErrorMessage,
      buildTriggerSchedule,
    }: {
      field: ScheduleField;
      getErrorMessage: (value: number | string) => string | undefined;
      buildTriggerSchedule: (value: number) => TriggerSchedule;
    }) =>
    (newValue: number | string | null) => {
      if (isReadOnly || !isDefined(newValue)) {
        return;
      }

      const errorMessage = getErrorMessage(newValue);

      setFieldError({ field, message: errorMessage });

      if (isDefined(errorMessage) || !isNumber(newValue)) {
        return;
      }

      onTriggerScheduleChange(buildTriggerSchedule(newValue));
    };

  const getMinuteOfHourErrorMessage = (newMinute: number | string) =>
    !isNumber(newMinute) || newMinute < 0 || newMinute > 59
      ? t`Invalid minute value "${newMinute}". Should be integer between 0 and 59`
      : undefined;

  return (
    <>
      <FormSelectFieldInput
        label={t`Trigger interval`}
        hint={t`Cron will be triggered at UTC time`}
        defaultValue={triggerSchedule.type}
        options={TRIGGER_SCHEDULE_TYPE_OPTIONS.map((option) => ({
          ...option,
          label: t(option.label),
        }))}
        readonly={isReadOnly}
        onChange={handleTypeChange}
      />
      {triggerSchedule.type === 'CUSTOM' && (
        <>
          <FormTextFieldInput
            label={t`Expression`}
            placeholder={t`0 */1 * * *`}
            error={getVisibleError('pattern')}
            onBlur={handleBlur}
            hint={
              getTriggerScheduleDescription(
                triggerSchedule,
                dateLocale.localeCatalog,
              ) ?? ''
            }
            readonly={isReadOnly}
            defaultValue={triggerSchedule.pattern}
            onChange={handlePatternChange}
          />
          <CronExpressionHelperLazy
            triggerSchedule={triggerSchedule}
            isVisible={isNonEmptyString(triggerSchedule.pattern) && !hasError}
            isScheduleVisible={false}
          />
        </>
      )}
      {triggerSchedule.type === 'DAYS' && (
        <>
          <FormNumberFieldInput
            label={t`Days between triggers`}
            error={getVisibleError('day')}
            onBlur={handleBlur}
            defaultValue={triggerSchedule.schedule.day}
            onChange={buildNumberChangeHandler({
              field: 'day',
              getErrorMessage: (newDay) =>
                !isNumber(newDay) || newDay <= 0
                  ? t`Invalid day value "${newDay}". Should be integer greater than 1`
                  : undefined,
              buildTriggerSchedule: (day) => ({
                type: 'DAYS',
                schedule: { ...triggerSchedule.schedule, day },
              }),
            })}
            placeholder={t`Enter number greater than 1`}
            readonly={isReadOnly}
          />
          <FormNumberFieldInput
            label={t`Trigger at hour (UTC)`}
            error={getVisibleError('hour')}
            onBlur={handleBlur}
            defaultValue={triggerSchedule.schedule.hour}
            onChange={buildNumberChangeHandler({
              field: 'hour',
              getErrorMessage: (newHour) =>
                !isNumber(newHour) || newHour < 0 || newHour > 23
                  ? t`Invalid hour value "${newHour}". Should be integer between 0 and 23`
                  : undefined,
              buildTriggerSchedule: (hour) => ({
                type: 'DAYS',
                schedule: { ...triggerSchedule.schedule, hour },
              }),
            })}
            placeholder={t`Enter number between 0 and 23`}
            readonly={isReadOnly}
          />
          <FormNumberFieldInput
            label={t`Trigger at minute (UTC)`}
            error={getVisibleError('minute')}
            onBlur={handleBlur}
            defaultValue={triggerSchedule.schedule.minute}
            onChange={buildNumberChangeHandler({
              field: 'minute',
              getErrorMessage: getMinuteOfHourErrorMessage,
              buildTriggerSchedule: (minute) => ({
                type: 'DAYS',
                schedule: { ...triggerSchedule.schedule, minute },
              }),
            })}
            placeholder={t`Enter number between 0 and 59`}
            readonly={isReadOnly}
          />
        </>
      )}
      {triggerSchedule.type === 'HOURS' && (
        <>
          <FormNumberFieldInput
            label={t`Hours between triggers`}
            error={getVisibleError('hour')}
            onBlur={handleBlur}
            defaultValue={triggerSchedule.schedule.hour}
            onChange={buildNumberChangeHandler({
              field: 'hour',
              getErrorMessage: (newHour) =>
                !isNumber(newHour) || newHour <= 0
                  ? t`Invalid hour value "${newHour}". Should be integer greater than 1`
                  : undefined,
              buildTriggerSchedule: (hour) => ({
                type: 'HOURS',
                schedule: { ...triggerSchedule.schedule, hour },
              }),
            })}
            placeholder={t`Enter number greater than 1`}
            readonly={isReadOnly}
          />
          <FormNumberFieldInput
            label={t`Trigger at minute (UTC)`}
            error={getVisibleError('minute')}
            onBlur={handleBlur}
            defaultValue={triggerSchedule.schedule.minute}
            onChange={buildNumberChangeHandler({
              field: 'minute',
              getErrorMessage: getMinuteOfHourErrorMessage,
              buildTriggerSchedule: (minute) => ({
                type: 'HOURS',
                schedule: { ...triggerSchedule.schedule, minute },
              }),
            })}
            placeholder={t`Enter number between 0 and 59`}
            readonly={isReadOnly}
          />
        </>
      )}
      {triggerSchedule.type === 'MINUTES' && (
        <FormNumberFieldInput
          label={t`Minutes between triggers`}
          error={getVisibleError('minute')}
          onBlur={handleBlur}
          defaultValue={triggerSchedule.schedule.minute}
          onChange={buildNumberChangeHandler({
            field: 'minute',
            getErrorMessage: (newMinute) => {
              if (!isNumber(newMinute) || newMinute <= 0) {
                return t`Invalid minute value "${newMinute}". Should be integer greater than 1`;
              }

              return newMinute > 60
                ? t`Minute value cannot exceed 60. For intervals greater than 60 minutes, use the "Hours" trigger type or a custom cron expression`
                : undefined;
            },
            buildTriggerSchedule: (minute) => ({
              type: 'MINUTES',
              schedule: { minute },
            }),
          })}
          placeholder={t`Enter number between 1 and 60`}
          readonly={isReadOnly}
        />
      )}
      {triggerSchedule.type !== 'CUSTOM' && (
        <CronExpressionHelperLazy
          triggerSchedule={triggerSchedule}
          isVisible={!hasError}
        />
      )}
    </>
  );
};
