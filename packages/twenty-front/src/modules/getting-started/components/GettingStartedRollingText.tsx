import { RollingText } from '@/ui/layout/animation/components/RollingText';

const ROLL_OFFSET_PERCENT = 60;

type GettingStartedRollingTextProps = {
  text: string;
};

export const GettingStartedRollingText = ({
  text,
}: GettingStartedRollingTextProps) => (
  <RollingText rollKey={text} rollOffsetPercent={ROLL_OFFSET_PERCENT}>
    {text}
  </RollingText>
);
