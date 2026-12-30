import { getRecordSharingReadOnlyDescription } from '@/object-record/record-sharing/utils/getRecordSharingReadOnlyDescription';

describe('getRecordSharingReadOnlyDescription', () => {
  it.each([
    {
      title: 'a private record',
      sharing: { isShareable: true, isPrivate: true },
      expected:
        'Only the creator of this record and people with full access to it can change who has access.',
    },
    {
      title: 'a record open by default',
      sharing: { isShareable: true, isPrivate: false },
      expected:
        'Only the creator of this record, people with full access to it and admins can change who has access.',
    },
    {
      title: 'a record of an object without record sharing',
      sharing: { isShareable: false, isPrivate: false },
      expected:
        'Access to {objectLabelPlural} is set by roles, not record by record.',
    },
  ])('should explain who can share $title', ({ sharing, expected }) => {
    expect(
      getRecordSharingReadOnlyDescription({
        sharing,
        objectLabelPlural: 'Companies',
      }).message,
    ).toBe(expected);
  });
});
