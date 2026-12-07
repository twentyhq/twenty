import { splitToolInfosWithinBytes } from 'src/engine/core-modules/tool-provider/utils/split-tool-infos-within-bytes.util';

const buildToolInfo = (name: string, schemaBytes: number) => ({
  name,
  inputSchema: { description: 'x'.repeat(schemaBytes) },
});

describe('splitToolInfosWithinBytes', () => {
  it('should return every tool when no limit is given', () => {
    const toolInfos = [
      buildToolInfo('first', 500),
      buildToolInfo('second', 500),
    ];

    expect(
      splitToolInfosWithinBytes({ toolInfos, maxBytes: undefined }),
    ).toEqual({ returnedToolInfos: toolInfos, deferredToolNames: [] });
  });

  it('should return the first tool even when it exceeds the limit alone', () => {
    const toolInfos = [buildToolInfo('bulky', 5_000)];

    expect(splitToolInfosWithinBytes({ toolInfos, maxBytes: 1_000 })).toEqual({
      returnedToolInfos: toolInfos,
      deferredToolNames: [],
    });
  });

  it('should defer the tools that do not fit with the ones already returned', () => {
    const first = buildToolInfo('first', 600);
    const bulky = buildToolInfo('bulky', 600);
    const small = buildToolInfo('small', 100);

    expect(
      splitToolInfosWithinBytes({
        toolInfos: [first, bulky, small],
        maxBytes: 1_000,
      }),
    ).toEqual({
      returnedToolInfos: [first, small],
      deferredToolNames: ['bulky'],
    });
  });
});
