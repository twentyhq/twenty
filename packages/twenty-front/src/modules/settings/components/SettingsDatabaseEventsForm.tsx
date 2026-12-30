import { WebhookEntitySelect } from '@/settings/developers/components/WebhookEntitySelect';
import { Select } from '@/ui/input/components/Select';
import { useIsMobile } from 'twenty-ui/utilities';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { IconBox, IconNorthStar, IconPlus, IconTrash } from 'twenty-ui/icon';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { IconButton } from 'twenty-ui/components/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

const OBJECT_DROPDOWN_WIDTH = 240;
const ACTION_DROPDOWN_WIDTH = 240;
const OBJECT_MOBILE_WIDTH = 150;
const ACTION_MOBILE_WIDTH = 140;

const StyledFilterRow = styled.div<{
  isMobile: boolean;
  hasRemoveColumn: boolean;
}>`
  align-items: center;
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: ${({ isMobile, hasRemoveColumn }) =>
    [
      `minmax(${isMobile ? OBJECT_MOBILE_WIDTH : OBJECT_DROPDOWN_WIDTH}px, 1fr)`,
      `${isMobile ? ACTION_MOBILE_WIDTH : ACTION_DROPDOWN_WIDTH}px`,
      hasRemoveColumn ? themeCssVariables.spacing[8] : '',
    ].join(' ')};
  margin-bottom: ${themeCssVariables.spacing[2]};
`;

export const SettingsDatabaseEventsForm = ({
  events,
  updateOperation,
  removeOperation,
  disabled = false,
  dropdownIdSuffix = '',
}: {
  events: { object: string | null; action: string; updatedFields?: string[] }[];
  updateOperation?: (
    index: number,
    field: 'object' | 'action',
    value: string | null,
  ) => void;
  removeOperation?: (index: number) => void;
  disabled?: boolean;
  dropdownIdSuffix?: string;
}) => {
  const { t } = useLingui();
  const isMobile = useIsMobile();

  const getActionOptions = (
    updatedFields?: string[],
  ): SelectOption<string>[] => {
    const hasSpecificFields =
      isDefined(updatedFields) && updatedFields.length > 0;

    return [
      { label: t`All`, value: '*', Icon: IconNorthStar },
      { label: t`Created`, value: 'created', Icon: IconPlus },
      {
        label: hasSpecificFields ? t`Updated (on specific fields)` : t`Updated`,
        value: 'updated',
        Icon: IconBox,
      },
      { label: t`Deleted`, value: 'deleted', Icon: IconTrash },
    ];
  };

  const isRemovable = (operation: (typeof events)[number]) =>
    isDefined(operation.object) && !disabled;

  const hasRemoveColumn = events.some(isRemovable);

  return (
    <>
      {events.map((operation, index) => (
        <StyledFilterRow
          key={index}
          isMobile={isMobile}
          hasRemoveColumn={hasRemoveColumn}
        >
          <WebhookEntitySelect
            dropdownId={`object-webhook-type-select-${index}${dropdownIdSuffix}`}
            value={operation.object}
            onChange={(newValue) =>
              updateOperation?.(index, 'object', newValue)
            }
            disabled={disabled}
          />
          <Select
            dropdownId={`operation-webhook-type-select-${index}${dropdownIdSuffix}`}
            value={operation.action}
            options={getActionOptions(operation.updatedFields)}
            onChange={(newValue) =>
              updateOperation?.(index, 'action', newValue)
            }
            fullWidth
            disabled={disabled}
          />
          {isRemovable(operation) && (
            <IconButton
              variant="ghost"
              size="md"
              aria-label={t`Remove filter`}
              onClick={() => removeOperation?.(index)}
            >
              <IconTrash />
            </IconButton>
          )}
        </StyledFilterRow>
      ))}
    </>
  );
};
