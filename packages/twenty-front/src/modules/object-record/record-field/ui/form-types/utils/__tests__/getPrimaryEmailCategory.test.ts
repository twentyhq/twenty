import { getPrimaryEmailCategory } from '@/object-record/record-field/ui/form-types/utils/getPrimaryEmailCategory';

describe('getPrimaryEmailCategory', () => {
  it('should read the category of the primary email', () => {
    expect(
      getPrimaryEmailCategory({
        primaryEmail: 'jane@acme.com',
        categories: { 'jane@acme.com': 'WORK' },
      }),
    ).toBe('WORK');
  });

  it('should read a variable key as typed', () => {
    expect(
      getPrimaryEmailCategory({
        primaryEmail: '{{trigger.object.workEmail}}',
        categories: { '{{trigger.object.workEmail}}': 'WORK' },
      }),
    ).toBe('WORK');
  });

  it('should fall back to the lowercased key the server stores', () => {
    expect(
      getPrimaryEmailCategory({
        primaryEmail: 'Jane@Acme.com',
        categories: { 'jane@acme.com': 'PERSONAL' },
      }),
    ).toBe('PERSONAL');
  });

  it('should return null without a primary email', () => {
    expect(
      getPrimaryEmailCategory({
        primaryEmail: '',
        categories: { '': 'WORK' },
      }),
    ).toBeNull();
  });
});
