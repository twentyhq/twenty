import { getRecordExportViewDraftOrThrow } from 'src/engine/core-modules/record-export/utils/get-record-export-view-draft-or-throw.util';

describe('getRecordExportViewDraftOrThrow', () => {
  it('reads a list of fields as a view showing only them', () => {
    expect(
      getRecordExportViewDraftOrThrow({
        fieldMetadataIds: ['field-1', 'field-2'],
      }),
    ).toEqual({
      viewFields: [
        { fieldMetadataId: 'field-1' },
        { fieldMetadataId: 'field-2' },
      ],
    });
  });

  it('keeps a view as sent', () => {
    const view = {
      viewFields: [
        { fieldMetadataId: 'company', relationTargetFieldMetadataId: 'name' },
      ],
      anyFieldFilterValue: 'acme',
    };

    expect(getRecordExportViewDraftOrThrow({ view })).toBe(view);
  });

  it.each([{}, { fieldMetadataIds: ['field-1'], view: { viewFields: [] } }])(
    'rejects anything but exactly one of them',
    (parameters) => {
      expect(() => getRecordExportViewDraftOrThrow(parameters)).toThrow(
        'An export needs either a view or a list of fields.',
      );
    },
  );
});
