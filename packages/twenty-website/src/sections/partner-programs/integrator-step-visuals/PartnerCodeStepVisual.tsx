'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';
import { IconCheck, IconCopy } from '@tabler/icons-react';

import {
  color,
  DURATION,
  EASING,
  FONT_WEIGHT,
  fontFamily,
  fontSize,
  radius,
  REDUCED_MOTION,
  spacing,
} from '@/tokens';

import { StepClickCursor } from './StepClickCursor';
import { STEP_CARD_CHROME } from './step-card-chrome';

const { scrub, timelineDelay } = STEP_CARD_CHROME;

const PARTNER_CODE = 'IT-TAKES-TWENTY';

// The approval lands, the code types out one character at a time, then it
// is copied. On scroll it follows the reader; when the stepper swipes it
// plays each time the step becomes active; reduced motion shows the panel
// done.
const CODE_DELAY_MS = 400;
const CODE_DURATION_MS = 900;
const COPY_DELAY_MS = CODE_DELAY_MS + CODE_DURATION_MS + 400;
const TIMELINE_MS = COPY_DELAY_MS + 700;

const EmailDetails = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: inherit;
  position: relative;
  opacity: 0;
  padding-top: calc(var(--card-heading-height) + ${spacing(2)});
  transition: opacity ${DURATION.lg} ${EASING.smooth};

  &[data-email-active] {
    opacity: calc(1 - var(--commission-open));
  }

  @media (prefers-reduced-motion: no-preference) {
    &[data-scrub] {
      opacity: clamp(
        0,
        min(
          (var(--email-open) - 0.72) / 0.28,
          (0.55 - var(--commission-open)) * 2
        ),
        1
      );
      transition: none;
    }
  }

  ${REDUCED_MOTION} {
    transition: none;
  }
`;

const EmailBody = styled.div`
  border-top: 1px solid ${color('white-20')};
  color: ${color('white')};
  display: flex;
  flex-direction: column;
  font-size: ${fontSize(4)};
  gap: 0;
  line-height: 1.4;
  margin-inline: var(--panel-inset);
  padding-block: ${spacing(5)};
`;

const MessageDetails = styled.dl`
  align-items: baseline;
  color: ${color('white-80')};
  display: grid;
  font-size: ${fontSize(3.5)};
  gap: ${spacing(1.5)} ${spacing(3)};
  grid-template-columns: max-content minmax(0, 1fr);
  line-height: 1.3;
  margin: 0;
  padding: ${spacing(2.5)} var(--panel-inset);

  dt {
    color: ${color('white-70')};
  }

  dd {
    margin: 0;
  }
`;

const SharingInstruction = styled.p`
  color: ${color('white-80')};
  font-size: ${fontSize(3.75)};
  margin-top: ${spacing(1)};
`;

const CodeField = styled.div`
  align-items: center;
  background: rgb(0 0 0 / 16%);
  border: 1px solid rgb(255 255 255 / 25%);
  border-radius: ${radius(2)};
  display: grid;
  gap: var(--panel-column-gap);
  grid-template-columns: minmax(0, 1fr) auto;
  min-height: ${spacing(11)};
  padding: ${spacing(2)} ${spacing(3)};
`;

const Subject = styled.dd`
  color: ${color('white')};
  font-weight: ${FONT_WEIGHT.medium};
`;

// Monospace, so each step of the reveal uncovers exactly one character.
const CodeText = styled.span`
  color: ${color('white')};
  font-family: ${fontFamily('mono')};
  font-size: ${fontSize(4)};
  justify-self: start;
  line-height: 1.2;
  white-space: nowrap;

  --d: ${CODE_DELAY_MS}ms;

  [data-email-active] & {
    animation: codeType ${CODE_DURATION_MS}ms steps(${PARTNER_CODE.length}, end)
      both;
    animation-delay: ${timelineDelay};
  }

  @keyframes codeType {
    from {
      clip-path: inset(0 100% 0 0);
    }
    to {
      clip-path: inset(0 0 0 0);
    }
  }

  ${REDUCED_MOTION} {
    animation: none !important;
  }
`;

const CopyAction = styled.span`
  --d: ${COPY_DELAY_MS}ms;
  display: grid;
  position: relative;

  & > span {
    align-self: center;
    display: flex;
    grid-area: 1 / 1;
  }
`;

const CopyIcon = styled.span`
  [data-email-active] & {
    animation: codeHide ${DURATION.xs} ${EASING.gentle} both;
    animation-delay: ${timelineDelay};
  }

  @keyframes codeHide {
    to {
      opacity: 0;
    }
  }

  ${REDUCED_MOTION} {
    animation: none !important;
    opacity: 0;
  }
`;

const CopiedIcon = styled.span`
  opacity: 0;
  transform: scale(0.85);

  [data-email-active] & {
    animation: codeShow ${DURATION.xs} ${EASING.gentle} both;
    animation-delay: ${timelineDelay};
  }

  @keyframes codeShow {
    to {
      opacity: 1;
      transform: none;
    }
  }

  /* Reduced motion shows the panel done: the check, not Copy. */
  ${REDUCED_MOTION} {
    animation: none !important;
    opacity: 1;
    transform: none;
  }
`;

export function PartnerCodeStepVisual({
  active,
  progress,
}: {
  active: boolean;
  progress?: number;
}) {
  const { i18n } = useLingui();

  return (
    <EmailDetails
      data-email-active={active ? '' : undefined}
      {...scrub(progress, TIMELINE_MS)}
    >
      <MessageDetails>
        <dt>{i18n._(msg`From`)}</dt>
        <dd>Twenty</dd>
        <dt>{i18n._(msg`To`)}</dt>
        <dd>{i18n._(msg`Brightline Studio`)}</dd>
        <dt>{i18n._(msg`Subject`)}</dt>
        <Subject>{i18n._(msg`Application approved`)}</Subject>
      </MessageDetails>
      <EmailBody>
        <CodeField>
          <CodeText>{PARTNER_CODE}</CodeText>
          <CopyAction>
            <CopyIcon>
              <IconCopy size={18} stroke={1.5} />
            </CopyIcon>
            <CopiedIcon>
              <IconCheck size={18} stroke={2} />
            </CopiedIcon>
            <StepClickCursor active={active} clickAtMs={COPY_DELAY_MS} />
          </CopyAction>
        </CodeField>
        <SharingInstruction>
          {i18n._(msg`Share this partner code with your clients.`)}
        </SharingInstruction>
      </EmailBody>
    </EmailDetails>
  );
}
