// The hero's composition, shared by every centered hero (Home, Pricing,
// Partner, Apps, the partner programs): the intro's measures and rhythm, the
// gap from the CTA row down to the visual, and the visual banner's height.
export const HERO_COMPOSITION: {
  headingMeasurePx: number;
  bodyMeasurePx: number;
  introGapSpacing: number;
  ctaToVisualGapPx: number;
  visualBannerHeight: string;
} = {
  headingMeasurePx: 672,
  bodyMeasurePx: 591,
  introGapSpacing: 8,
  ctaToVisualGapPx: 68,
  // every hero's visual banner (the partners globe, the halftone scenes):
  // 396 at desktop (0.36 × 1100), scaling down to 202 on a phone, as the
  // globe always did
  visualBannerHeight: 'clamp(202px, 36vw, 396px)',
};
