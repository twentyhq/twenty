import { isValidUuid } from '@/utils/validation/isValidUuid';

describe('isValidUuid', () => {
  it('should return true for a valid UUID', () => {
    expect(isValidUuid('123e4567-e89b-12d3-a456-426614174000')).toBe(true);
    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidUuid('017f22e2-79b0-7cc3-98c4-dc0c0c07398f')).toBe(true);
  });

  it.each([6, 8])('accepts UUIDv%s with a valid variant', (version) => {
    expect(isValidUuid(`bbbbbbbb-bbbb-${version}bbb-8bbb-bbbbbbbbbbbb`)).toBe(
      true,
    );
  });

  it.each([
    '00000000-0000-0000-0000-000000000000',
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    'FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF',
  ])('rejects the reserved UUID %s', (value) => {
    expect(isValidUuid(value)).toBe(false);
  });

  it('should return false for an invalid UUID', () => {
    expect(isValidUuid('017f22e2-79b0-7cc3-18c4-dc0c0c07398f')).toBe(false);
    expect(isValidUuid('invalid-uuid')).toBe(false);
    expect(isValidUuid('12345')).toBe(false);
    expect(isValidUuid('550e8400e29b41d4a716446655440000')).toBe(false);
    expect(isValidUuid('')).toBe(false);
    expect(isValidUuid('123e4567-e89b-12d3-a456-42661417400-')).toBe(false);
    expect(isValidUuid('123e4567-e89b-12d3-a456-42661417400')).toBe(false);
    expect(isValidUuid('123e4567-e89b-12d3-a456-42661417400)')).toBe(false);
    expect(isValidUuid('123e4567-e89b-12d3-a456-4266141740001')).toBe(false);
  });
});
