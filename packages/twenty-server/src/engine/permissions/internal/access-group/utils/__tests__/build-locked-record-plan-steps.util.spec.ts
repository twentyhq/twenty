import { buildLockedRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-locked-record-plan-steps.util';

const NOW = 1_700_000_000_000;

const buildLockedRetry = (attemptCount: number) =>
  buildLockedRecordPlanSteps({
    objectMetadataId: 'person',
    lockedRecordIds: ['record-1'],
    fromRelatedObjectMetadataIds: ['company'],
    attemptCount,
  })[0].lockedRetry;

describe('buildLockedRecordPlanSteps', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should keep the locked ids and trail in a record step', () => {
    expect(
      buildLockedRecordPlanSteps({
        objectMetadataId: 'person',
        lockedRecordIds: ['record-1', 'record-2'],
        fromRelatedObjectMetadataIds: ['company'],
        attemptCount: 1,
      }),
    ).toEqual([
      {
        type: 'record',
        objectMetadataId: 'person',
        recordIds: ['record-1', 'record-2'],
        fromRelatedObjectMetadataIds: ['company'],
        isComputed: false,
        lockedRetry: {
          attemptCount: 1,
          retryAt: NOW + 1_000,
          isExhausted: false,
        },
      },
    ]);
  });

  it('should double the retry delay at each attempt', () => {
    expect(
      [1, 2, 3, 4].map(
        (attemptCount) => buildLockedRetry(attemptCount)?.retryAt,
      ),
    ).toEqual([NOW + 1_000, NOW + 2_000, NOW + 4_000, NOW + 8_000]);
  });

  it('should mark the step exhausted from the fifth attempt', () => {
    expect(buildLockedRetry(4)?.isExhausted).toBe(false);
    expect(buildLockedRetry(5)?.isExhausted).toBe(true);
  });

  it('should build no step when no record is locked', () => {
    expect(
      buildLockedRecordPlanSteps({
        objectMetadataId: 'person',
        lockedRecordIds: [],
        fromRelatedObjectMetadataIds: [],
        attemptCount: 1,
      }),
    ).toEqual([]);
  });
});
