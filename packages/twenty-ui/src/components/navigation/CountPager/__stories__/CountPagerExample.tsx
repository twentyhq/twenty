import { useState } from 'react';

import { CountPager } from '../CountPager';
import { type CountPagerProps } from '../types/CountPagerProps';

export const CountPagerExample = ({
  disabled,
  isCompact,
  positionPlacement,
}: Pick<CountPagerProps, 'disabled' | 'isCompact' | 'positionPlacement'>) => {
  const [index, setIndex] = useState(0);

  return (
    <CountPager
      aria-label="Review item"
      index={index}
      count={3}
      onIndexChange={setIndex}
      positionText={isCompact ? `${index + 1}/3` : `${index + 1} of 3`}
      previousLabel="Previous item"
      nextLabel="Next item"
      disabled={disabled}
      isCompact={isCompact}
      positionPlacement={positionPlacement}
    />
  );
};
