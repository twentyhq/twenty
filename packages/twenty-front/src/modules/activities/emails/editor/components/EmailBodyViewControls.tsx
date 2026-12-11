import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { SegmentedControl } from 'twenty-ui/components/input';
import {
  IconCode,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconEye,
  IconLayoutColumns,
  IconPencil,
} from 'twenty-ui/icon';
import { Field } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { type EmailBodyView } from '@/activities/emails/types/EmailBodyView';
import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';

// Its own field, so the body field around it doesn't name or validate the switch.
const StyledControls = styled(Field.Root)`
  align-items: center;
  display: flex;
  flex-direction: row;
  gap: ${themeCssVariables.spacing[2]};
`;

type EmailBodyViewControlsProps = {
  view: EmailBodyView;
  onViewChange: (view: EmailBodyView) => void;
  device: EmailPreviewDevice;
  onDeviceChange: (device: EmailPreviewDevice) => void;
  editView: 'code' | 'rich';
  isWideLayout: boolean;
  readonly?: boolean;
};

export const EmailBodyViewControls = ({
  view,
  onViewChange,
  device,
  onDeviceChange,
  editView,
  isWideLayout,
  readonly = false,
}: EmailBodyViewControlsProps) => {
  const { t } = useLingui();

  const isPreviewShown = readonly || view !== 'edit';

  return (
    <StyledControls>
      {!readonly && (
        <SegmentedControl
          aria-label={t`Email view`}
          size="sm"
          itemWidth="content"
          value={view}
          onValueChange={onViewChange}
          options={[
            editView === 'code'
              ? {
                  value: 'edit',
                  startIcon: <IconCode />,
                  'aria-label': t`Code`,
                }
              : {
                  value: 'edit',
                  startIcon: <IconPencil />,
                  'aria-label': t`Edit`,
                },
            ...(isWideLayout
              ? [
                  {
                    value: 'split' as const,
                    startIcon: <IconLayoutColumns />,
                    'aria-label': t`Side by side`,
                  },
                ]
              : []),
            {
              value: 'preview',
              startIcon: <IconEye />,
              'aria-label': t`Preview`,
            },
          ]}
        />
      )}
      {isWideLayout && isPreviewShown && (
        <SegmentedControl
          aria-label={t`Preview device`}
          size="sm"
          itemWidth="content"
          value={device}
          onValueChange={onDeviceChange}
          options={[
            {
              value: 'desktop',
              startIcon: <IconDeviceDesktop />,
              'aria-label': t`Desktop`,
            },
            {
              value: 'mobile',
              startIcon: <IconDeviceMobile />,
              'aria-label': t`Mobile`,
            },
          ]}
        />
      )}
    </StyledControls>
  );
};
