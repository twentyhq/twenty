import { isDefined } from '@/utils/validation/isDefined';

const DEFINE_FRONT_COMPONENT_IMPORT_PATTERN =
  /import\s*\{\s*define(?:Settings)?FrontComponent\s*(?:,\s*)?\}\s*from\s*['"][^'"]+['"];?\n?/g;

const DEFINE_FRONT_COMPONENT_EXPORT_OPENING_PATTERN =
  /export\s+default\s+define(?:Settings)?FrontComponent\s*\(/;

const IDENTIFIER_COMPONENT_VALUE_PATTERN =
  /component\s*:\s*([A-Za-z_$][\w$]*)\s*[,}]/;

const FRONT_COMPONENT_DEFINITION_NAME = '__frontComponentDefinition';

// The sandbox cannot translate, so the pager of an app card is named in English.
const TOOL_CALL_REQUEST_PAGER_LABELS = {
  previousLabel: 'Previous request',
  nextLabel: 'Next request',
  'aria-label': 'Requests',
};

// The app picks the twenty-sdk and twenty-ui versions, so the wrapper reaches them through their global keys.
const TOOL_CALL_REQUEST_PAGER_PROVIDER_SOURCE = `
function __subscribeToFrontComponentExecutionContext(listener) {
  const listeners = (globalThis.__twentySdkContextListeners__ ??= new Set());
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function __getToolCallRequestPager() {
  return globalThis.__twentySdkExecutionContext__?.toolCallRequestPager ?? null;
}
function __changeToolCallRequestIndex(index) {
  return globalThis.frontComponentHostCommunicationApi?.changeToolCallRequestIndex?.(index);
}
function __ToolCallRequestPagerProvider({ children }) {
  const toolCallRequestPager = __useSyncExternalStore(
    __subscribeToFrontComponentExecutionContext,
    __getToolCallRequestPager,
  );
  const approvalCardPager = __useMemo(
    () =>
      toolCallRequestPager === null
        ? null
        : {
            index: toolCallRequestPager.index,
            count: toolCallRequestPager.count,
            onIndexChange: __changeToolCallRequestIndex,
            positionText:
              toolCallRequestPager.index + 1 + '/' + toolCallRequestPager.count,
            ...${JSON.stringify(TOOL_CALL_REQUEST_PAGER_LABELS)},
          },
    [toolCallRequestPager],
  );
  const ApprovalCardPagerContext = (globalThis.__twentyUiApprovalCardPagerContext__ ??=
    __createContext(null));
  return __frontComponentJsx(ApprovalCardPagerContext.Provider, {
    value: approvalCardPager,
    children,
  });
}
`;

export const unwrapDefineFrontComponentToDirectExport = (
  sourceCode: string,
): string => {
  if (!DEFINE_FRONT_COMPONENT_EXPORT_OPENING_PATTERN.test(sourceCode)) {
    return sourceCode;
  }

  let transformedSource = sourceCode.replace(
    DEFINE_FRONT_COMPONENT_IMPORT_PATTERN,
    '',
  );

  transformedSource = transformedSource.replace(
    DEFINE_FRONT_COMPONENT_EXPORT_OPENING_PATTERN,
    `const ${FRONT_COMPONENT_DEFINITION_NAME} = (`,
  );

  const identifierComponentMatch = transformedSource.match(
    IDENTIFIER_COMPONENT_VALUE_PATTERN,
  );

  if (isDefined(identifierComponentMatch)) {
    const wrappedComponentName = identifierComponentMatch[1];

    transformedSource = transformedSource.replace(
      new RegExp(`export\\s+(const|function)\\s+${wrappedComponentName}\\b`),
      `$1 ${wrappedComponentName}`,
    );
  }

  return (
    `import { createRoot as __createRoot } from 'react-dom/client';\n` +
    `import { createContext as __createContext, useEffect as __useEffect, useMemo as __useMemo, useSyncExternalStore as __useSyncExternalStore } from 'react';\n` +
    `import { jsx as __frontComponentJsx } from 'react/jsx-runtime';\n` +
    transformedSource +
    TOOL_CALL_REQUEST_PAGER_PROVIDER_SOURCE +
    `\nexport default function __renderFrontComponent(__container, __props = {}) {
      return new Promise((resolve, reject) => {
        let hasSettled = false;
        const timeout = setTimeout(() => {
          settle(reject, new Error('Front component initial render timed out.'));
        }, 30000);
        function settle(callback, value) {
          hasSettled = true;
          clearTimeout(timeout);
          callback(value);
        }
        function FrontComponentReadyEffect() {
          __useEffect(() => {
            settle(resolve);
          }, []);
          return __frontComponentJsx(__ToolCallRequestPagerProvider, {
            children: __frontComponentJsx(${FRONT_COMPONENT_DEFINITION_NAME}.component, __props),
          });
        }
        try {
          __createRoot(__container, { onUncaughtError(error) {
            if (hasSettled) {
              queueMicrotask(() => { throw error; });
              return;
            }
            settle(reject, error);
          } }).render(__frontComponentJsx(FrontComponentReadyEffect, {}));
        } catch (error) {
          settle(reject, error);
        }
      });
    }\n`
  );
};
