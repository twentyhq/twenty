import { transformSync } from 'esbuild';
import { vi } from 'vitest';

import { unwrapDefineFrontComponentToDirectExport } from '@/front-component-renderer/build/utils/unwrap-define-front-component-to-direct-export';
import { FRONT_COMPONENT_CONTEXT_KEY } from '@/sdk/front-component/constants/front-component-context-key';
import { FRONT_COMPONENT_LISTENERS_KEY } from '@/sdk/front-component/constants/front-component-listeners-key';
import { frontComponentHostCommunicationApi } from '@/sdk/front-component/globals/frontComponentHostCommunicationApi';

const INLINE_EXPRESSION_COMPONENT_SOURCE = `import { defineFrontComponent } from 'twenty-sdk/define';

import { SUMMARIZE_COMPANY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createSummarizeRecordEffect } from 'src/front-components/utils/create-summarize-record-effect';
import { SUMMARIZE_TARGETS } from 'src/front-components/utils/summarize-target';

const SummarizeRecordEffect = createSummarizeRecordEffect(SUMMARIZE_TARGETS.company)

export default defineFrontComponent({
  universalIdentifier: SUMMARIZE_COMPANY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'Summarize Company',
  description: 'Asks AI to summarize the selected company',
  isHeadless: true,
  component: createSummarizeRecordEffect(SUMMARIZE_TARGETS.company),
});
`;

const IDENTIFIER_COMPONENT_SOURCE = `import { defineFrontComponent } from 'twenty-sdk/define';

import { SUMMARIZE_COMPANY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createSummarizeRecordEffect } from 'src/front-components/utils/create-summarize-record-effect';
import { SUMMARIZE_TARGETS } from 'src/front-components/utils/summarize-target';

const SummarizeRecordEffect = createSummarizeRecordEffect(SUMMARIZE_TARGETS.company)

export default defineFrontComponent({
  universalIdentifier: SUMMARIZE_COMPANY_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'Summarize Company',
  description: 'Asks AI to summarize the selected company',
  isHeadless: true,
  component: SummarizeRecordEffect,
});
`;

const SETTINGS_COMPONENT_SOURCE = `import { defineSettingsFrontComponent } from 'twenty-sdk/define';

import { APP_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AppSettings } from 'src/front-components/components/AppSettings';

export default defineSettingsFrontComponent({
  universalIdentifier: APP_SETTINGS_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'app-settings',
  description: 'Custom settings tab',
  component: AppSettings,
});
`;

const APPROVAL_CARD_PAGER_PROVIDER = 'approval-card-pager-provider';

type RenderedElement = {
  component: (props: object) => RenderedElement;
  props: object;
};

type ProvidedPager = {
  onIndexChange: (index: number) => void;
};

const loadRenderer = ({
  render,
  useEffect = () => {},
  onCreateRoot = () => {},
  onProvidePager = () => {},
  shouldProvideApprovalCardPager = false,
  approvalCardPagerModule = {},
}: {
  render: (element: RenderedElement) => void;
  useEffect?: (effect: () => void) => void;
  onCreateRoot?: (options: { onUncaughtError: (error: Error) => void }) => void;
  onProvidePager?: (pager: ProvidedPager | null) => void;
  shouldProvideApprovalCardPager?: boolean;
  approvalCardPagerModule?: object;
}) => {
  const source = unwrapDefineFrontComponentToDirectExport(
    `
    import { defineFrontComponent } from 'twenty-sdk/define';
    export default defineFrontComponent({ component: () => null });
  `,
    { shouldProvideApprovalCardPager },
  );
  const { code } = transformSync(source, { format: 'cjs' });
  const bundleModule: {
    exports: {
      default?: (container: object, props?: object) => Promise<void>;
    };
  } = { exports: {} };
  const requireModule = (specifier: string) => {
    if (specifier === 'react') {
      return {
        useEffect,
        useMemo: (factory: () => unknown) => factory(),
        useSyncExternalStore: (
          subscribe: (onStoreChange: () => void) => () => void,
          getSnapshot: () => unknown,
        ) => {
          subscribe(() => {});

          return getSnapshot();
        },
      };
    }
    if (specifier === 'react-dom/client') {
      return {
        createRoot: (
          _container: object,
          options: { onUncaughtError: (error: Error) => void },
        ) => {
          onCreateRoot(options);
          return { render };
        },
      };
    }
    if (specifier === 'react/jsx-runtime') {
      return {
        jsx: (component: unknown, props: { pager?: ProvidedPager | null }) => {
          if (component === APPROVAL_CARD_PAGER_PROVIDER) {
            onProvidePager(props.pager ?? null);
          }

          return { component, props };
        },
      };
    }
    if (specifier === 'twenty-ui/components/feedback') {
      return approvalCardPagerModule;
    }
    throw new Error(`Unexpected import: ${specifier}`);
  };

  new Function('module', 'exports', 'require', code)(
    bundleModule,
    bundleModule.exports,
    requireModule,
  );

  if (typeof bundleModule.exports.default !== 'function') {
    throw new Error('The compiled component did not export a renderer.');
  }

  return { default: bundleModule.exports.default };
};

describe('unwrapDefineFrontComponentToDirectExport', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('renders the component when component is an inline factory call', () => {
    const output = unwrapDefineFrontComponentToDirectExport(
      INLINE_EXPRESSION_COMPONENT_SOURCE,
    );

    expect(output).toContain(
      'component: createSummarizeRecordEffect(SUMMARIZE_TARGETS.company),',
    );
    expect(output).toContain(
      '__frontComponentJsx(__frontComponentDefinition.component, __props)',
    );
    expect(output).not.toContain('defineFrontComponent');
  });

  it('renders the component when component is a bare identifier', () => {
    const output = unwrapDefineFrontComponentToDirectExport(
      IDENTIFIER_COMPONENT_SOURCE,
    );

    expect(output).toContain('component: SummarizeRecordEffect,');
    expect(output).toContain(
      '__frontComponentJsx(__frontComponentDefinition.component, __props)',
    );
    expect(output).not.toContain('defineFrontComponent');
  });

  it('produces an equivalent renderer for the inline and identifier forms', () => {
    const inlineOutput = unwrapDefineFrontComponentToDirectExport(
      INLINE_EXPRESSION_COMPONENT_SOURCE,
    );
    const identifierOutput = unwrapDefineFrontComponentToDirectExport(
      IDENTIFIER_COMPONENT_SOURCE,
    );

    const renderer =
      'export default function __renderFrontComponent(__container, __props = {})';

    expect(inlineOutput).toContain(renderer);
    expect(identifierOutput).toContain(renderer);
  });

  it('renders the component when defined with defineSettingsFrontComponent', () => {
    const output = unwrapDefineFrontComponentToDirectExport(
      SETTINGS_COMPONENT_SOURCE,
    );

    expect(output).toContain('component: AppSettings,');
    expect(output).toContain(
      '__frontComponentJsx(__frontComponentDefinition.component, __props)',
    );
    expect(output).not.toContain('defineSettingsFrontComponent');
  });

  it('leaves a source without a defineFrontComponent default export untouched', () => {
    const source = `import { useEffect } from 'react';

export const createSummarizeRecordEffect = () => () => null;
`;

    expect(unwrapDefineFrontComponentToDirectExport(source)).toBe(source);
  });

  it('passes data props and waits for the initial commit', async () => {
    vi.useFakeTimers();
    const renderedElements: unknown[] = [];
    const effects: (() => void)[] = [];
    const props = { records: [{ id: 'sample', name: 'Example' }] };
    const renderer = loadRenderer({
      render: (element) =>
        renderedElements.push(element.component(element.props)),
      useEffect: (effect) => effects.push(effect),
    });
    const onReady = vi.fn();
    const result = renderer.default({}, props).then(onReady);

    await Promise.resolve();
    expect(onReady).not.toHaveBeenCalled();
    expect(renderedElements).toEqual([
      { component: expect.any(Function), props },
    ]);
    effects.forEach((effect) => effect());
    await result;
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('imports the approval card pager provider only when asked to', () => {
    expect(
      unwrapDefineFrontComponentToDirectExport(IDENTIFIER_COMPONENT_SOURCE),
    ).not.toContain('twenty-ui/components/feedback');
    expect(
      unwrapDefineFrontComponentToDirectExport(IDENTIFIER_COMPONENT_SOURCE, {
        shouldProvideApprovalCardPager: true,
      }),
    ).toContain("from 'twenty-ui/components/feedback'");
  });

  it('provides the tool call request pager to the approval card of the component', async () => {
    vi.useFakeTimers();
    const changeToolCallRequestIndex = vi.fn();
    const toolCallRequestPager = { index: 1, count: 3 };
    const executionContextListeners = new Set<() => void>();

    vi.stubGlobal(FRONT_COMPONENT_LISTENERS_KEY, executionContextListeners);
    vi.stubGlobal(FRONT_COMPONENT_CONTEXT_KEY, {
      toolCallRequestPager: {
        ...toolCallRequestPager,
        fieldOfALaterHost: 'ignored',
      },
    });
    frontComponentHostCommunicationApi.changeToolCallRequestIndex =
      changeToolCallRequestIndex;

    const providedPagers: (ProvidedPager | null)[] = [];
    const renderer = loadRenderer({
      render: (element) => {
        const pagerProvider = element.component(element.props);

        pagerProvider.component(pagerProvider.props);
      },
      onProvidePager: (pager) => providedPagers.push(pager),
      shouldProvideApprovalCardPager: true,
      approvalCardPagerModule: {
        ApprovalCardPagerProvider: APPROVAL_CARD_PAGER_PROVIDER,
      },
    });

    void renderer.default({}).catch(() => {});

    expect(executionContextListeners.size).toBe(1);
    expect(providedPagers).toEqual([
      {
        ...toolCallRequestPager,
        onIndexChange: expect.any(Function),
        positionText: '2/3',
        previousLabel: 'Previous request',
        nextLabel: 'Next request',
      },
    ]);
    expect(providedPagers[0]).not.toHaveProperty('fieldOfALaterHost');

    providedPagers[0]?.onIndexChange(2);

    expect(changeToolCallRequestIndex.mock.calls).toEqual([[2]]);

    frontComponentHostCommunicationApi.changeToolCallRequestIndex = undefined;
    await vi.runOnlyPendingTimersAsync();
  });

  it('renders the component alone when the app twenty-ui has no approval card pager provider', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(FRONT_COMPONENT_LISTENERS_KEY, new Set());
    vi.stubGlobal(FRONT_COMPONENT_CONTEXT_KEY, {
      toolCallRequestPager: { index: 0, count: 2 },
    });

    const renderedChildren: unknown[] = [];
    const onProvidePager = vi.fn();
    const renderer = loadRenderer({
      render: (element) => {
        const pagerProvider = element.component(element.props);

        renderedChildren.push(pagerProvider.component(pagerProvider.props));
      },
      onProvidePager,
      shouldProvideApprovalCardPager: true,
    });

    void renderer.default({}).catch(() => {});

    expect(onProvidePager).not.toHaveBeenCalled();
    expect(renderedChildren).toEqual([
      { component: expect.any(Function), props: {} },
    ]);

    await vi.runOnlyPendingTimersAsync();
  });

  it('rejects the initial render when mounting fails', async () => {
    vi.useFakeTimers();
    const error = new Error('Cannot mount component');
    const renderer = loadRenderer({
      render: () => {
        throw error;
      },
    });

    await expect(renderer.default({})).rejects.toThrow(error);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reports an initial React error only through the render promise', async () => {
    vi.useFakeTimers();
    const queueMicrotask = vi.spyOn(globalThis, 'queueMicrotask');
    const error = new Error('Initial React render failed');
    const renderer = loadRenderer({
      render: () => {},
      onCreateRoot: ({ onUncaughtError }) => onUncaughtError(error),
    });

    await expect(renderer.default({})).rejects.toThrow(error);

    expect(queueMicrotask).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['commit', 'timeout'])(
    'reports later React errors after the initial %s',
    async (settlement) => {
      vi.useFakeTimers();
      const effects: (() => void)[] = [];
      const rootOptions = { onUncaughtError: (_error: Error) => {} };
      const renderer = loadRenderer({
        render: (element) => element.component(element.props),
        useEffect: (effect) => effects.push(effect),
        onCreateRoot: (options) => {
          rootOptions.onUncaughtError = options.onUncaughtError;
        },
      });
      const result = renderer.default({});
      if (settlement === 'commit') {
        effects.forEach((effect) => effect());
        await result;
      } else {
        const rejection = expect(result).rejects.toThrow(
          'Front component initial render timed out.',
        );
        await vi.advanceTimersByTimeAsync(30_000);
        await rejection;
      }

      const queueMicrotask = vi
        .spyOn(globalThis, 'queueMicrotask')
        .mockImplementation(() => {});
      const error = new Error('Later React render failed');
      rootOptions.onUncaughtError(error);

      expect(queueMicrotask).toHaveBeenCalledTimes(1);
      expect(queueMicrotask.mock.calls[0][0]).toThrow(error);
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it('rejects when the first render never commits', async () => {
    vi.useFakeTimers();
    const renderer = loadRenderer({ render: () => {} });
    const result = renderer.default({});
    const rejection = expect(result).rejects.toThrow(
      'Front component initial render timed out.',
    );

    await vi.advanceTimersByTimeAsync(30_000);

    await rejection;
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps imports used by a non-default definition', () => {
    const source =
      "import { defineFrontComponent } from 'twenty-sdk/define';\nexport const definition = defineFrontComponent({ component: () => null });";
    expect(unwrapDefineFrontComponentToDirectExport(source)).toBe(source);
  });

  it('unwraps a multiline import with a trailing comma', () => {
    const source = IDENTIFIER_COMPONENT_SOURCE.replace(
      'import { defineFrontComponent }',
      'import {\n  defineFrontComponent,\n}',
    );
    const output = unwrapDefineFrontComponentToDirectExport(source);

    expect(output).not.toContain('defineFrontComponent');
    expect(output).toContain('__frontComponentDefinition.component');
  });

  it('handles long whitespace after the definition import without backtracking', () => {
    const source = IDENTIFIER_COMPONENT_SOURCE.replace(
      "import { defineFrontComponent } from 'twenty-sdk/define';",
      `import { defineFrontComponent${' '.repeat(50_000)}! } from 'twenty-sdk/define';`,
    );

    const startedAt = performance.now();
    const output = unwrapDefineFrontComponentToDirectExport(source);

    expect(output).toContain('__frontComponentDefinition.component');
    expect(performance.now() - startedAt).toBeLessThan(1000);
  });
});
