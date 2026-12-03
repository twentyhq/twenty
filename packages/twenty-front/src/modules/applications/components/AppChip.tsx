import { useApplicationChipData } from '@/applications/hooks/useApplicationChipData';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import {
  Avatar,
  type AvatarSize,
  Chip,
} from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type AppChipProps = {
  size?: AvatarSize;
  applicationId?: string | null;
  // Resolved display url (e.g. the registration's logoUrl); takes precedence
  // over the logo computed from the installed application, which stays the
  // fallback when it fails to load.
  logoUrl?: string | null;
  fallbackApplicationData?: {
    logoUrl?: string | null;
    name?: string | null;
  };
  className?: string;
  chipOnly?: boolean;
  rounded?: boolean;
  pulsing?: boolean;
};

const StyledContainer = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: inline-flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
`;

export const AppChip = ({
  applicationId,
  size = 'sm',
  logoUrl,
  fallbackApplicationData,
  className,
  chipOnly = false,
  rounded = false,
  pulsing = false,
}: AppChipProps) => {
  const { applicationChipData } = useApplicationChipData({
    applicationId,
    fallbackApplicationData,
  });
  const [failedLogoUrl, setFailedLogoUrl] = useState<string>();
  const preferredLogoUrl =
    isNonEmptyString(logoUrl) && logoUrl !== failedLogoUrl
      ? logoUrl
      : undefined;

  const avatar = (
    <Avatar
      shape={rounded ? 'circle' : 'square'}
      variant={rounded ? 'soft' : 'outline'}
      size={size}
      src={getAbsoluteImageUrl(preferredLogoUrl ?? applicationChipData.logo)}
      imageProps={{
        onLoadingStatusChange: (status) => {
          if (status === 'error' && isNonEmptyString(preferredLogoUrl)) {
            setFailedLogoUrl(preferredLogoUrl);
          }
        },
      }}
      name={applicationChipData.name}
      colorSeed={applicationChipData.seed}
      color={applicationChipData.colors?.color}
      backgroundColor={applicationChipData.colors?.backgroundColor}
      borderColor={applicationChipData.colors?.borderColor}
      pulsing={pulsing}
    />
  );

  return (
    <StyledContainer className={className}>
      {chipOnly ? (
        avatar
      ) : (
        <Chip
          variant="plain"
          color="secondary"
          weight="regular"
          startElement={avatar}
          style={{
            blockSize: 'auto',
            color: 'inherit',
            fontSize: 'inherit',
            fontWeight: themeCssVariables.font.weight.regular,
            gap: 'inherit',
            minWidth: 0,
            paddingBlock: 0,
          }}
        >
          {applicationChipData.name}
        </Chip>
      )}
    </StyledContainer>
  );
};
