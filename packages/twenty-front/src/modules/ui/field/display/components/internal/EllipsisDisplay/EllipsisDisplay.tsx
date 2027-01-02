import { css } from '@linaria/core';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';
import { isDefined } from 'twenty-shared/utils';

const styles = {
  ellipsis: css`
    height: ${themeCssVariables.spacing[5]};
    line-height: ${themeCssVariables.spacing[5]};
    max-width: 100%;
    width: 100%;
  `,
};

type EllipsisDisplayProps = {
  children: React.ReactNode;
  maxWidth?: number;
};

export const EllipsisDisplay = ({
  children,
  maxWidth,
}: EllipsisDisplayProps) => (
  <Text
    truncate
    className={styles.ellipsis}
    style={isDefined(maxWidth) ? { maxWidth: `${maxWidth}px` } : undefined}
  >
    {children}
  </Text>
);
