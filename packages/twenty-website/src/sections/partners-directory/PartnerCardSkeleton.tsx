import { styled } from '@linaria/react';

import {
  color,
  radius,
  REDUCED_MOTION,
  semanticColor,
  spacing,
} from '@/tokens';

const Card = styled.div`
  animation: partnerCardSkeletonPulse 1.4s ease-in-out infinite;
  background-color: ${color('white')};
  border: 1px solid ${semanticColor.line};
  border-radius: ${radius(2)};
  overflow: hidden;

  @keyframes partnerCardSkeletonPulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.55;
    }
  }

  ${REDUCED_MOTION} {
    animation: none;
  }
`;

const Cover = styled.div`
  background-color: ${semanticColor.line};
  height: 160px;
`;

const Content = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${spacing(4)};
  padding: ${spacing(6)};
`;

const Line = styled.div`
  background-color: ${semanticColor.line};
  border-radius: ${radius(1)};
  height: ${spacing(4)};

  &[data-width='short'] {
    width: 40%;
  }

  &[data-width='long'] {
    width: 85%;
  }
`;

export function PartnerCardSkeleton() {
  return (
    <Card aria-hidden>
      <Cover />
      <Content>
        <Line data-width="short" />
        <Line data-width="long" />
        <Line data-width="long" />
      </Content>
    </Card>
  );
}
