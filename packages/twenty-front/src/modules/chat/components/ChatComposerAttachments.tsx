import { CHAT_COMPOSER_BOX_GAP } from '@/chat/constants/ChatComposerBoxGap';
import { styled } from '@linaria/react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Children, isValidElement, type ReactNode, useState } from 'react';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledClip = styled.div`
  flex-shrink: 0;
  margin-bottom: calc(-1 * ${CHAT_COMPOSER_BOX_GAP});
  overflow: hidden;
`;

const AnimatedClip = motion.create(StyledClip);

const StyledContent = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  overflow-x: auto;
  overscroll-behavior-x: contain;
  padding-bottom: ${CHAT_COMPOSER_BOX_GAP};
  position: relative;
`;

const AnimatedContent = motion.create(StyledContent);

const StyledTileSlot = styled(motion.div)`
  flex-shrink: 0;
`;

type ChatComposerAttachmentsProps = {
  hasAttachments: boolean;
  children: ReactNode;
};

export const ChatComposerAttachments = ({
  hasAttachments,
  children,
}: ChatComposerAttachmentsProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const [collapsingSnapshot, setCollapsingSnapshot] = useState<{
    childKeys: string;
    children: ReactNode;
  }>();
  const childKeys = Children.toArray(children)
    .filter(isValidElement)
    .map((child) => child.key)
    .join();

  if (hasAttachments && collapsingSnapshot?.childKeys !== childKeys) {
    setCollapsingSnapshot({ childKeys, children });
  }

  const duration = shouldReduceMotion ? 0 : theme.animation.duration.fast;
  const displayedChildren = hasAttachments
    ? children
    : collapsingSnapshot?.children;

  return (
    <AnimatedClip
      initial={false}
      animate={{ height: hasAttachments ? 'auto' : 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : theme.animation.duration.normal,
      }}
      onAnimationComplete={() => {
        if (!hasAttachments) {
          setCollapsingSnapshot(undefined);
        }
      }}
    >
      <AnimatedContent layoutScroll inert={!hasAttachments}>
        <AnimatePresence initial={false} mode="popLayout">
          {Children.toArray(displayedChildren)
            .filter(isValidElement)
            .map((child) => (
              <StyledTileSlot
                key={child.key}
                layout="position"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration }}
              >
                {child}
              </StyledTileSlot>
            ))}
        </AnimatePresence>
      </AnimatedContent>
    </AnimatedClip>
  );
};
