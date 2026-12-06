'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';
import {
  IconBuilding,
  IconChartBar,
  IconCheck,
  IconCode,
  IconForms,
  IconMail,
  IconSend,
  IconUsers,
} from '@tabler/icons-react';

import { clampProgress, usePrefersReducedMotion } from '@/platform/motion';
import {
  color,
  DURATION,
  EASING,
  fontSize,
  radius,
  REDUCED_MOTION,
  spacing,
} from '@/tokens';

import { cssVariableStyle } from '@/ui/css-variable-style';

import { CommissionStepVisual } from './CommissionStepVisual';
import { PartnerCodeStepVisual } from './PartnerCodeStepVisual';
import { StepClickCursor } from './StepClickCursor';
import { STEP_CARD_CHROME } from './step-card-chrome';
import { useStepAutoplayTime } from './use-step-autoplay-time';

const { Panel, PanelHeader, Row, RowLabel, RowValue, Stage, scrub, scrubTime } =
  STEP_CARD_CHROME;

const TYPE_DURATION_MS = 480;
const FIELD_INTERVAL_MS = TYPE_DURATION_MS + 120;
const SEND_DELAY_MS = 2 * FIELD_INTERVAL_MS + TYPE_DURATION_MS + 350;
const TIMELINE_MS = SEND_DELAY_MS + 300;

// Each morph spans the end of one step and the beginning of the next.
const MORPH_START = 0.72;
const MORPH_SPAN = 0.52;

const ApplicationPanel = styled(Panel)`
  --email-open: 0;
  --surface-open: min(1, var(--email-open) / 0.75);
  --card-heading-height: ${spacing(10)};
  --commission-open: var(--commission-step);
  --form-width: 77cqw;
  --email-width: 86%;

  background: transparent;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding: 0;
  && {
    width: calc(
      var(--form-width) + (var(--email-width) - var(--form-width)) *
        (var(--email-open) - var(--commission-open))
    );
  }
  transition: width ${DURATION.lg} ${EASING.smooth};

  @container (max-width: 380px) {
    --form-width: calc(100cqw - ${spacing(4)});
    --email-width: calc(100% - ${spacing(2)});
  }

  &[data-confirmed] {
    --email-open: 1;
  }

  @media (prefers-reduced-motion: no-preference) {
    [data-scrub] & {
      --email-open: clamp(
        0,
        (var(--step-position) - ${MORPH_START}) / ${MORPH_SPAN},
        1
      );
      --commission-open: clamp(
        0,
        (var(--step-position) - ${1 + MORPH_START}) / ${MORPH_SPAN},
        1
      );
      transition: none;
    }
  }

  ${REDUCED_MOTION} {
    transition: none;
  }
`;

const ApplicationForm = styled.div`
  align-self: end;
  background: ${color('black')};
  border-radius: inherit;
  display: flex;
  flex-direction: column;
  gap: inherit;
  grid-area: 1 / 1;
  padding: var(--panel-padding);
  clip-path: inset(0);
  transition: clip-path ${DURATION.lg} ${EASING.smooth};

  [data-confirmed] & {
    clip-path: inset(0 0 100% 0);
    visibility: hidden;
    transition: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    [data-scrub] & {
      justify-self: end;
      width: var(--form-width);
      --retreat: clamp(0, (var(--email-open) - 0.18) / 0.82, 1);
      clip-path: inset(0 0 calc(100% * var(--retreat)));
      transform: translateY(calc(100% * var(--retreat)));

      > * {
        opacity: clamp(0, 1 - var(--email-open) / 0.18, 1);
      }
      visibility: visible;
      transition: none;
    }
  }

  ${REDUCED_MOTION} {
    transition: none;
  }
`;

const CardTrack = styled.div`
  display: flex;
  flex-direction: column;
  gap: inherit;
  grid-area: 1 / 1;
  justify-content: flex-end;
  min-width: 0;
`;

const ResultCard = styled.div`
  display: flex;
  flex-direction: column;
  flex-grow: var(--commission-open);
  gap: inherit;
  padding: var(--panel-padding);
  position: relative;
  transition: flex-grow ${DURATION.lg} ${EASING.smooth};

  [data-scrub] & {
    transition: none;
  }

  ${REDUCED_MOTION} {
    transition: none;
  }
`;

const SubmitCursorTarget = styled.span`
  bottom: calc(var(--panel-padding) + ${spacing(5)});
  left: 65%;
  position: absolute;
  pointer-events: none;
`;

const FormFields = styled.div`
  display: grid;
  gap: ${spacing(3)};
  padding-block: ${spacing(2)} ${spacing(3)};
`;

const FormField = styled.div`
  --field-accent: color-mix(in srgb, ${color('blue')} 60%, ${color('white')});
  display: grid;
  gap: ${spacing(1)} var(--panel-column-gap);
  grid-template-columns: var(--panel-icon-width) minmax(0, 1fr);
  padding-inline-start: var(--panel-inset);

  > svg {
    color: var(--field-accent);
    grid-area: 2 / 1;
    place-self: center;
  }
`;

const FieldLabel = styled.span`
  color: ${color('white-70')};
  font-size: ${fontSize(3.25)};
  line-height: 1.25;
  grid-column: 2;
`;

const InputFrame = styled.div`
  align-items: center;
  background: ${color('charcoal')};
  border: 1px solid color-mix(in srgb, ${color('white')} 12%, transparent);
  border-radius: ${radius(3)};
  color: ${color('white-70')};
  display: grid;
  grid-area: 2 / 2;
  min-height: clamp(${spacing(8)}, 8.5cqw, ${spacing(11)});
  min-width: 0;
  padding: ${spacing(1.5)} ${spacing(3)};

  &[data-typing] {
    border-color: var(--field-accent);
  }
`;

const FieldValue = styled(RowValue)`
  line-height: 1.25;
  overflow-wrap: anywhere;
  white-space: pre-wrap;

  [data-typing] &::after {
    background: var(--field-accent);
    content: '';
    display: inline-block;
    height: 1em;
    margin-inline-end: -1px;
    vertical-align: -0.12em;
    width: 1px;
  }
`;

const SUBMIT_CLIP_PATH = `polygon(
    0 0,
    100% 0,
    100% calc(100% - var(--cut, 10px)),
    calc(100% - var(--cut, 10px)) 100%,
    0 100%
  )`;

const SubmitRow = styled(Row)`
  clip-path: ${SUBMIT_CLIP_PATH};
  color: ${color('white-70')};
  grid-template-columns: minmax(0, 1fr);
  padding: 0;
`;

const Status = styled(RowLabel)`
  align-items: center;
  color: inherit;
  display: flex;
  gap: ${spacing(2)};
  grid-area: 1 / 1;
  justify-content: center;
  min-height: ${spacing(10)};
  padding: ${spacing(2)};
`;

// The surface starts at the in-flow submit row and expands to the panel edges.
const SentLayer = styled.div`
  display: flex;
  flex-direction: column;
  inset: 0;
  justify-content: flex-end;
  padding: calc(var(--panel-padding) * (1 - var(--surface-open)));
  pointer-events: none;
  position: absolute;
  transition: padding ${DURATION.lg} ${EASING.smooth};

  [data-scrub] & {
    transition: none;
  }

  ${REDUCED_MOTION} {
    transition: none;
  }
`;

const SentStatus = styled(Status)`
  background-color: color-mix(
    in srgb,
    ${color('blue')},
    ${color('black')} calc(100% * var(--commission-open))
  );
  --cut: calc(10px * (1 - var(--surface-open)));
  border-top-left-radius: calc(${radius(5)} * var(--surface-open));
  color: ${color('white')};
  clip-path: ${SUBMIT_CLIP_PATH};
  flex-grow: var(--surface-open);
  position: relative;
  opacity: 0;
  transition:
    flex-grow ${DURATION.lg} ${EASING.smooth},
    clip-path ${DURATION.lg} ${EASING.smooth},
    border-top-left-radius ${DURATION.lg} ${EASING.smooth},
    background-color ${DURATION.lg} ${EASING.smooth},
    opacity 0s ${DURATION.lg};

  &[data-sent] {
    opacity: 1;
    transition-delay: 0s;
  }

  &[data-timed-send] {
    opacity: 1;
    transition-delay: 0s, 0s, 0s, 0s, ${SEND_DELAY_MS}ms;
  }

  [data-scrub] & {
    transition: none;
  }

  ${REDUCED_MOTION} {
    opacity: 1;
    transition: none;
  }
`;

const MovingCardTitle = styled.div`
  --center-weight: calc(1 - var(--surface-open));
  --commission-title-swap: clamp(0, (var(--commission-open) - 0.35) / 0.3, 1);
  --title-swap: clamp(0, (var(--surface-open) - 0.38) / 0.24, 1);
  align-items: center;
  display: grid;
  left: calc(
    50% * var(--center-weight) + (var(--panel-padding) + var(--panel-inset)) *
      var(--surface-open)
  );
  top: calc(
    50% * var(--center-weight) +
      (var(--panel-padding) + var(--card-heading-height) / 2) *
      var(--surface-open)
  );
  position: absolute;
  translate: calc(-50% * var(--center-weight)) -50%;
  width: max-content;
  max-width: 100%;
  transition:
    left ${DURATION.lg} ${EASING.smooth},
    top ${DURATION.lg} ${EASING.smooth},
    translate ${DURATION.lg} ${EASING.smooth};

  > * {
    grid-area: 1 / 1;
    transition:
      opacity ${DURATION.lg} ${EASING.smooth},
      translate ${DURATION.lg} ${EASING.smooth};
  }

  [data-scrub] &,
  [data-scrub] & > * {
    transition: none;
  }

  ${REDUCED_MOTION} {
    &,
    > * {
      transition: none;
    }
  }
`;

const ButtonTitle = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${spacing(2)};
  justify-self: center;
  opacity: calc(1 - var(--title-swap));
`;

const CardHeading = styled(PanelHeader)`
  grid-template-columns: var(--panel-icon-width) auto;
  letter-spacing: normal;
  opacity: min(var(--title-swap), 1 - var(--commission-title-swap));
  translate: 0 calc(-1em * var(--commission-title-swap));

  &[data-commission-title] {
    opacity: var(--commission-title-swap);
    translate: 0 calc(1em * (1 - var(--commission-title-swap)));
  }

  padding: 0;
  text-transform: none;
`;

const FIELDS = [
  {
    id: 'company',
    Icon: IconBuilding,
    label: msg`Company`,
    value: msg`Brightline Studio`,
  },
  {
    id: 'clients',
    Icon: IconUsers,
    label: msg`Clients on Twenty`,
    value: msg`12 clients`,
  },
  {
    id: 'project',
    Icon: IconCode,
    label: msg`What you built`,
    value: msg`Automated lead routing`,
  },
];

export function ApplyStepVisual({
  active,
  progress,
  stepOffset = 0,
}: {
  active: boolean;
  progress?: number;
  stepOffset?: number;
}) {
  const { i18n } = useLingui();
  const confirmed = stepOffset > 0;
  const showCommission = stepOffset === 2;
  const reducedMotion = usePrefersReducedMotion();
  const autoplay =
    active && !confirmed && progress === undefined && !reducedMotion;
  const swipeTime = useStepAutoplayTime(autoplay, TIMELINE_MS);
  const elapsed =
    progress === undefined ? swipeTime : scrubTime(progress, TIMELINE_MS);
  const typingTime =
    active && !confirmed && !reducedMotion ? elapsed : TIMELINE_MS;
  const sent =
    confirmed || (progress !== undefined && elapsed >= SEND_DELAY_MS);
  const formProgress = confirmed && progress !== undefined ? 1 : progress;

  return (
    <Stage
      aria-hidden
      data-active={active ? '' : undefined}
      {...scrub(formProgress, TIMELINE_MS)}
    >
      <ApplicationPanel
        data-confirmed={confirmed ? '' : undefined}
        style={cssVariableStyle({
          '--commission-step': Number(showCommission),
          '--step-position':
            progress === undefined ? undefined : stepOffset + progress,
        })}
      >
        <ApplicationForm>
          <PanelHeader>
            <IconForms size={20} stroke={1.5} />
            {i18n._(msg`Partner application`)}
          </PanelHeader>
          <FormFields>
            {FIELDS.map(({ id, Icon, label, value }, index) => {
              const fieldTime = typingTime - index * FIELD_INTERVAL_MS;
              const typing = fieldTime >= 0 && fieldTime < TYPE_DURATION_MS;
              const characters = Array.from(i18n._(value));
              const count = Math.floor(
                clampProgress(fieldTime / TYPE_DURATION_MS) * characters.length,
              );

              return (
                <FormField key={id}>
                  <FieldLabel>{i18n._(label)}</FieldLabel>
                  <Icon size={20} stroke={1.5} />
                  <InputFrame data-typing={typing ? '' : undefined}>
                    <FieldValue>
                      {characters.slice(0, count).join('')}
                    </FieldValue>
                  </InputFrame>
                </FormField>
              );
            })}
          </FormFields>
          <SubmitRow>
            <Status>
              <IconSend size={16} stroke={1.5} />
              {i18n._(msg`Submit application`)}
            </Status>
          </SubmitRow>
        </ApplicationForm>
        <CardTrack>
          <ResultCard>
            <SentLayer>
              <SentStatus
                as="div"
                data-sent={sent ? '' : undefined}
                data-timed-send={
                  active && progress === undefined && !sent ? '' : undefined
                }
              >
                <MovingCardTitle>
                  <ButtonTitle>
                    <IconCheck size={16} stroke={2} />
                    {i18n._(msg`Application sent`)}
                  </ButtonTitle>
                  <CardHeading>
                    <IconMail size={20} stroke={1.5} />
                    {i18n._(msg`Confirmation email`)}
                  </CardHeading>
                  <CardHeading data-commission-title="">
                    <IconChartBar size={20} stroke={1.5} />
                    {i18n._(msg`Commission`)}
                  </CardHeading>
                </MovingCardTitle>
              </SentStatus>
            </SentLayer>
            <PartnerCodeStepVisual
              active={active && confirmed}
              progress={showCommission && progress !== undefined ? 1 : progress}
            />

            <CommissionStepVisual
              active={active && showCommission}
              progress={
                progress !== undefined && !showCommission ? 0 : progress
              }
            />
            <SubmitCursorTarget>
              <StepClickCursor
                active={active && !confirmed}
                clickAtMs={SEND_DELAY_MS}
              />
            </SubmitCursorTarget>
          </ResultCard>
        </CardTrack>
      </ApplicationPanel>
    </Stage>
  );
}
