import { useLingui } from '@lingui/react/macro';
import { BooleanValue } from 'twenty-ui/components/data-display';

type BooleanDisplayProps = {
  value: boolean | null | undefined;
};

export const BooleanDisplay = ({ value }: BooleanDisplayProps) => {
  const { t } = useLingui();

  return (
    <BooleanValue value={value} trueLabel={t`True`} falseLabel={t`False`} />
  );
};
