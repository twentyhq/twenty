import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import {
  FONT_WEIGHT,
  fontFamily,
  fontSize,
  radius,
  semanticColor,
  spacing,
} from '@/tokens';

const Frame = styled.div`
  align-items: center;
  border: 1px solid ${semanticColor.line};
  border-radius: ${radius(2)};
  display: flex;
  flex-direction: column;
  padding: ${spacing(12)} ${spacing(6)};
  text-align: center;
`;

const Title = styled.h3`
  color: ${semanticColor.ink};
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(4.5)};
  font-weight: ${FONT_WEIGHT.medium};
  line-height: ${fontSize(6)};
`;

const Text = styled.p`
  color: ${semanticColor.inkMuted};
  font-family: ${fontFamily('sans')};
  font-size: ${fontSize(4)};
  line-height: ${fontSize(5.5)};
  margin-top: ${spacing(2)};
  max-width: ${spacing(110)};
`;

const Action = styled.div`
  margin-top: ${spacing(4)};
`;

type EmptyStateProps = {
  action?: ReactNode;
  body?: string;
  title: string;
};

export function EmptyState({ action, body, title }: EmptyStateProps) {
  return (
    <Frame>
      <Title>{title}</Title>
      {isDefined(body) && <Text>{body}</Text>}
      {isDefined(action) && <Action>{action}</Action>}
    </Frame>
  );
}
