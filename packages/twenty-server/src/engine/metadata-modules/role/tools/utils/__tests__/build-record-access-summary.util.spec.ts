import { buildRecordAccessSummary } from 'src/engine/metadata-modules/role/tools/utils/build-record-access-summary.util';

const FULL_ACCESS = {
  canRead: true,
  canUpdate: true,
  canSoftDelete: true,
  canDelete: true,
};

describe('buildRecordAccessSummary', () => {
  it('defers diagnosis while access is changing', () => {
    const summary = buildRecordAccessSummary({
      records: [{ ...FULL_ACCESS, canUpdate: false }],
      isPropagationInProgress: true,
    });

    expect(summary).toContain('Recheck after propagation');
    expect(summary).not.toContain('list_roles');
  });

  it('scopes the counts and distinguishes a denied operation from its cause', () => {
    const summary = buildRecordAccessSummary({
      records: [{ ...FULL_ACCESS, canDelete: false }],
      isPropagationInProgress: false,
    });

    expect(summary).toContain('soft-delete 1 and permanently delete 0');
    expect(summary).toContain('list_roles by roleId');
  });

  it('suggests checking record-specific access when grants differ', () => {
    const summary = buildRecordAccessSummary({
      records: [FULL_ACCESS, { ...FULL_ACCESS, canUpdate: false }],
      isPropagationInProgress: false,
    });

    expect(summary).toContain('read 2, update 1');
    expect(summary).toContain('row rules and sharing');
  });

  it('keeps field checks distinct without prescribing a role change for fully granted actions', () => {
    const summary = buildRecordAccessSummary({
      records: [FULL_ACCESS],
      isPropagationInProgress: false,
    });

    expect(summary).toContain('field restrictions');
    expect(summary).not.toContain('role');
  });
});
