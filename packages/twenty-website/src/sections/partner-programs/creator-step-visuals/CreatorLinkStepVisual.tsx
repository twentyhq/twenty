'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { styled } from '@linaria/react';
import { IconSend } from '@tabler/icons-react';
import { color, FONT_WEIGHT, fontSize, radius, spacing } from '@/tokens';

const CREATOR_LINK = 'twenty.com/?via=opsletter';

const Message = styled.div`
  --gutter: clamp(${spacing(3)}, 4cqw, ${spacing(7)});
  display: flex;
  flex-direction: column;
  grid-area: 1 / 1;
  min-height: 0;
  min-width: 0;
  opacity: var(--mail-opacity);
  color: ${color('black')};
  padding-bottom: var(--gutter);

  @container (max-width: 330px) {
    --gutter: ${spacing(2.5)};
  }
`;

const Folder = styled.div`
  display: flex;
  align-items: center;
  gap: ${spacing(2)};
  padding: ${spacing(3)} var(--gutter);
  margin-bottom: var(--gutter);
  border-top-left-radius: ${radius(5)};
  background: color-mix(in srgb, currentColor 5%, transparent);
  font-size: ${fontSize(3.25)};
  @container (max-width: 380px) {
    padding-block: ${spacing(1.5)};
    margin-bottom: ${spacing(1.5)};
  }
`;

const MailHeader = styled.div`
  display: grid;
  gap: clamp(${spacing(2)}, 2cqw, ${spacing(4)});
  margin-inline: var(--gutter);
  padding-bottom: var(--gutter);
  border-bottom: 1px solid currentColor;
  border-color: color-mix(in srgb, currentColor 18%, transparent);
`;

const Subject = styled.strong`
  font-size: clamp(${fontSize(4.5)}, 4.4cqw, ${fontSize(7)});
  font-weight: ${FONT_WEIGHT.medium};
  line-height: 1.15;
  text-wrap: balance;
`;

const Sender = styled.div`
  display: grid;
  font-size: ${fontSize(3.5)};
  line-height: 1.35;
  strong {
    font-weight: ${FONT_WEIGHT.medium};
  }
  small {
    font-size: ${fontSize(3)};
    opacity: 0.72;
  }
`;

const Letter = styled.div`
  display: grid;
  align-content: start;
  gap: clamp(${spacing(2)}, 2cqw, ${spacing(4)});
  margin: var(--gutter) var(--gutter) 0;
  font-size: ${fontSize(3.75)};
  line-height: 1.45;

  p {
    margin: 0;
  }

  @container (max-width: 380px) {
    font-size: ${fontSize(3.5)};
    line-height: 1.3;
  }
`;

const IllustrationBanner = styled.div`
  align-items: flex-end;
  background: ${color('chalk')};
  border: 1px solid ${color('black-10')};
  border-radius: ${radius(2)};
  display: flex;
  height: clamp(${spacing(10)}, 13cqw, ${spacing(22)});
  justify-content: center;
  margin-bottom: ${spacing(2)};
  overflow: clip;

  img {
    display: block;
    height: auto;
    opacity: 0.6;
    transform: translateY(40%);
    width: 72%;
  }
`;

const ReferralLink = styled.span`
  color: ${color('blue')};
  overflow-wrap: anywhere;
  text-decoration: underline;
  text-underline-offset: 0.15em;
`;

export function CreatorLinkStepVisual() {
  const { i18n } = useLingui();
  return (
    <Message>
      <Folder>
        <IconSend size={15} />
        {i18n._(msg`Sent`)}
      </Folder>
      <MailHeader>
        <Subject>{i18n._(msg`Reader pitches in Twenty`)}</Subject>
        <Sender>
          <strong>The Ops Letter</strong>
          <small>{i18n._(msg`To: Newsletter subscribers`)}</small>
        </Sender>
      </MailHeader>
      <Letter>
        <IllustrationBanner aria-hidden>
          <img
            src="/images/partners/creator-referrals/referral-links.webp"
            width={1040}
            height={346}
            alt=""
          />
        </IllustrationBanner>
        <p>{i18n._(msg`Hi readers,`)}</p>
        <p>
          {i18n._(
            msg`We keep reader pitches in Twenty. When it’s time to plan an issue, our shortlist is already there.`,
          )}
        </p>
        <ReferralLink>{CREATOR_LINK}</ReferralLink>
        <p>{i18n._(msg`— The Ops Letter`)}</p>
      </Letter>
    </Message>
  );
}
