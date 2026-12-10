import { VariablePickerContainer } from '@/ui/input/components/VariablePickerContainer';
import { VariablePickerTrigger } from '@/ui/input/components/VariablePickerTrigger';
import { useLingui } from '@lingui/react/macro';
import { IconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconVariablePlus } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

type ChartDashboardDateFilterPickerTriggerProps = {
  isAttachedToInput: boolean;
};

export const ChartDashboardDateFilterPickerTrigger = ({
  isAttachedToInput,
}: ChartDashboardDateFilterPickerTriggerProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  if (isAttachedToInput) {
    return (
      <VariablePickerContainer>
        <Dropdown.Trigger
          aria-label={t`Connect dashboard filter`}
          render={<VariablePickerTrigger />}
          nativeButton={false}
        >
          <IconVariablePlus size={theme.icon.size.md} />
        </Dropdown.Trigger>
      </VariablePickerContainer>
    );
  }

  return (
    <Dropdown.Trigger
      render={
        <IconButton aria-label={t`Connect dashboard filter`} variant="ghost">
          <IconVariablePlus color={themeCssVariables.font.color.tertiary} />
        </IconButton>
      }
    />
  );
};
