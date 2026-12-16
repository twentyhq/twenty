'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import {
  IconForms,
  IconLink,
  IconUsers,
  IconSpeakerphone,
  IconSend,
} from '@/icons';
import { clampProgress } from '@/platform/motion';
import { color, fontSize, radius, spacing } from '@/tokens';
import { STEP_CARD_CHROME } from '../integrator-step-visuals/step-card-chrome';

const { Panel, PanelHeader, RowValue, RowLabel } = STEP_CARD_CHROME;

const Form = styled(Panel)`
  align-self: end;
  background: ${color('white')};
  grid-area: 1 / 1;
  justify-self: end;
  min-height: auto;
  opacity: var(--form-opacity);
  overflow: clip;
  width: var(--form-width);
`;

const Cover = styled.div`
  background: ${color('blue')}
    url('/images/partners/creator-referrals/creator-desk-duotone.webp') center
    top / 92% auto no-repeat;
  height: clamp(${spacing(14)}, 19cqw, ${spacing(30)});
  margin: calc(-1 * var(--panel-padding)) calc(-1 * var(--panel-padding)) 0;
`;

const FormHeader = styled(PanelHeader)`
  color: ${color('black')};

  > svg {
    color: ${color('blue')};
  }
`;

const FormFields = styled.div`
  display: grid;
  gap: ${spacing(3)};
  padding-block: ${spacing(2)} ${spacing(3)};

  @container (max-width: 330px) {
    gap: ${spacing(1.5)};
    padding-block: 0 ${spacing(1)};
  }
`;

const FormField = styled.div`
  display: grid;
  gap: ${spacing(1)} var(--panel-column-gap);
  grid-template-columns: var(--panel-icon-width) minmax(0, 1fr);
  padding-inline-start: var(--panel-inset);

  > svg {
    color: ${color('blue')};
    grid-area: 2 / 1;
    place-self: center;
  }
`;

const FieldLabel = styled.span`
  color: ${color('graphite')};
  font-size: ${fontSize(3.25)};
  line-height: 1.25;
  grid-column: 2;
`;

const InputFrame = styled.div`
  align-items: center;
  background: ${color('neutral')};
  border: 1px solid ${color('silver')};
  border-radius: ${radius(3)};
  display: grid;
  grid-area: 2 / 2;
  min-height: clamp(${spacing(8)}, 8.5cqw, ${spacing(11)});
  min-width: 0;
  padding: ${spacing(1.5)} ${spacing(3)};

  &[data-typing] {
    background: ${color('white')};
    border-color: ${color('blue')};
  }
`;

const FieldValue = styled(RowValue)`
  color: ${color('black')};
  line-height: 1.25;
  overflow-wrap: anywhere;
  white-space: pre-wrap;

  [data-typing] &::after {
    background: ${color('blue')};
    content: '';
    display: inline-block;
    height: 1em;
    margin-inline-end: -1px;
    vertical-align: -0.12em;
    width: 1px;
  }
`;

const Submit = styled(RowLabel)`
  align-items: center;
  background: ${color('neutral')};
  color: ${color('graphite')};
  clip-path: polygon(
    0 0,
    100% 0,
    100% calc(100% - 10px),
    calc(100% - 10px) 100%,
    0 100%
  );
  display: flex;
  gap: ${spacing(2)};
  height: var(--submit-height);
  justify-content: center;

  &[data-ready] {
    background: ${color('blue')};
    color: ${color('white')};
  }
`;

const CREATOR_CHANNEL = 'theopsletter.example';

const FIELDS = [
  {
    Icon: IconLink,
    label: msg`Main channel (URL)`,
  },
  {
    Icon: IconUsers,
    label: msg`Audience size`,
    value: msg`12k newsletter subscribers`,
  },
  {
    Icon: IconSpeakerphone,
    label: msg`Promotion plan`,
    value: msg`Hands-on CRM guides`,
  },
];

const FIELD_STAGGER = 0.21;
const TYPING_DURATION = 0.18;

export function CreatorApplyStepVisual({ position }: { position: number }) {
  const { i18n } = useLingui();
  return (
    <Form>
      <Cover aria-hidden />
      <FormHeader>
        <IconForms size={20} stroke={1.5} />
        {i18n._(msg`Creator application`)}
      </FormHeader>
      <FormFields>
        {FIELDS.map(({ Icon, label, value }, index) => {
          const elapsed = position - index * FIELD_STAGGER;
          const characters = Array.from(
            isDefined(value) ? i18n._(value) : CREATOR_CHANNEL,
          );
          const length = Math.floor(
            clampProgress(elapsed / TYPING_DURATION) * characters.length,
          );
          return (
            <FormField key={label.id}>
              <FieldLabel>{i18n._(label)}</FieldLabel>
              <Icon size={20} stroke={1.5} />
              <InputFrame
                data-typing={
                  elapsed >= 0 && elapsed < TYPING_DURATION ? '' : undefined
                }
              >
                <FieldValue>{characters.slice(0, length).join('')}</FieldValue>
              </InputFrame>
            </FormField>
          );
        })}
      </FormFields>
      <Submit
        data-ready={
          position >= (FIELDS.length - 1) * FIELD_STAGGER + TYPING_DURATION
            ? ''
            : undefined
        }
      >
        <IconSend size={16} />
        {i18n._(msg`Submit application`)}
      </Submit>
    </Form>
  );
}
