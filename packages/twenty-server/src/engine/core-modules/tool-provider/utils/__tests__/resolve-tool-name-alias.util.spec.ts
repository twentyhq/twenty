import { resolveToolNameAlias } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name-alias.util';

describe('resolveToolNameAlias', () => {
  it('maps a renamed tool to its current name', () => {
    expect(resolveToolNameAlias('get_views')).toBe('list_views');
    expect(resolveToolNameAlias('create_field_metadata')).toBe('create_fields');
  });

  it('leaves current names unchanged', () => {
    expect(resolveToolNameAlias('list_views')).toBe('list_views');
  });

  it('ignores inherited object keys', () => {
    expect(resolveToolNameAlias('toString')).toBe('toString');
  });
});
