import { render } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { SKELETON_HEIGHT_SIZES } from '@ui/primitives/feedback';

import { SkeletonLine } from '../SkeletonLine';

describe('SkeletonLine', () => {
  it('forwards dimensions and the ref to a single decorative line by default', () => {
    const ref = createRef<HTMLSpanElement>();
    const { container } = render(
      <SkeletonLine ref={ref} width="40%" height={SKELETON_HEIGHT_SIZES.s} />,
    );

    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
    expect(ref.current).toHaveStyle({ width: '40%', height: '16px' });
    expect(ref.current).toHaveAttribute('data-animated');
  });

  it('groups repeated placeholders in one loading region', () => {
    const { container } = render(<SkeletonLine count={3} gap="0.5rem" />);
    const loadingRegions = container.querySelectorAll('[aria-live="polite"]');
    const loadingRegion = loadingRegions.item(0);

    expect(loadingRegions).toHaveLength(1);
    expect(loadingRegion).toHaveAttribute('aria-busy', 'true');
    expect(loadingRegion).toHaveStyle({ gap: '0.5rem' });
    expect(loadingRegion.children).toHaveLength(3);

    for (const placeholder of loadingRegion.children) {
      expect(placeholder).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('stops marking the loading region busy when animation is disabled', () => {
    const { container, rerender } = render(<SkeletonLine />);

    rerender(<SkeletonLine animated={false} />);

    expect(container.querySelector('[aria-live="polite"]')).toHaveAttribute(
      'aria-busy',
      'false',
    );
    expect(container.querySelector('[aria-hidden="true"]')).not.toHaveAttribute(
      'data-animated',
    );
  });
});
