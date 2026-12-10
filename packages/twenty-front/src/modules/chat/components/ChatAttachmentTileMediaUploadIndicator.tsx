import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Loader } from 'twenty-ui/primitives/feedback';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledIndicator = styled(motion.span)`
  background: ${themeCssVariables.background.primary};
  border-radius: ${themeCssVariables.border.radius.pill};
  bottom: ${themeCssVariables.spacing[1]};
  display: flex;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  right: ${themeCssVariables.spacing[1]};
`;

type ChatAttachmentTileMediaUploadIndicatorProps = {
  fileName: string;
  isUploading: boolean;
};

export const ChatAttachmentTileMediaUploadIndicator = ({
  fileName,
  isUploading,
}: ChatAttachmentTileMediaUploadIndicatorProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {isUploading && (
        <StyledIndicator
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: shouldReduceMotion ? 0 : theme.animation.duration.fast,
          }}
        >
          <Loader role="status" aria-label={t`Uploading ${fileName}`} />
        </StyledIndicator>
      )}
    </AnimatePresence>
  );
};
