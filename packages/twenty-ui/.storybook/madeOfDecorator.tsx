import { type Decorator } from '@storybook/react-vite';
import { createElement, Fragment, isValidElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import * as ICON_EXPORTS from '@ui/icon';
import { type IconComponent } from '@ui/icon';
import { ThemeProvider } from '@ui/theme';
import { addons } from 'storybook/preview-api';

// Prototype: feeds the "Made of" panel. Reads what the story's component
// imports, finds the rendered pieces of each primitive by their CSS module
// classes, finds which part receives each prop, and outlines pieces on request.
const SOURCES = import.meta.glob(
  [
    '../src/components/**/*.{ts,tsx}',
    '../src/primitives/**/*.{ts,tsx}',
    '!../src/**/__stories__/**',
    '!../src/**/__tests__/**',
    '!../src/**/*.d.ts',
  ],
  { query: '?raw', import: 'default' },
) as Record<string, () => Promise<string>>;

const STYLE_MODULES = import.meta.glob(
  [
    '../src/components/**/*.module.scss',
    '../src/primitives/**/*.module.scss',
    '!../src/**/__stories__/**',
  ],
  { import: 'default' },
) as Record<string, () => Promise<Record<string, string>>>;

const UI_IMPORT =
  /from '@ui\/(primitives|components)\/([\w-]+)\/(\w+)\/([^']+)'/g;
const BASE_UI_IMPORT = /from '@base-ui\/react\/([\w-]+)'/g;

// The icon set of Twenty UI, by export name. An icon prop travels to the panel
// as a name (a React element cannot cross to the manager) and is turned back
// into the icon here.
const ICONS = Object.fromEntries(
  Object.entries(ICON_EXPORTS).filter(
    ([name, value]) =>
      /^Icon[A-Z]/.test(name) &&
      (typeof value === 'function' ||
        (typeof value === 'object' && value !== null)),
  ),
) as Record<string, IconComponent>;

export const ICON_NAMES = Object.keys(ICONS).sort();

export const isIconProp = (propName: string) => /icon$/i.test(propName);

export const iconNameOf = (value: unknown) =>
  isValidElement(value)
    ? ICON_NAMES.find((name) => ICONS[name] === value.type)
    : ICON_NAMES.find((name) => ICONS[name] === value);

const ICONS_REQUEST = 'made-of/icons-request';
const ICONS_EVENT = 'made-of/icons';
let iconMarkup: Record<string, string> | undefined;

// Drawn once, on the panel's request, with the React already loaded here.
const renderIcons = () => {
  if (iconMarkup !== undefined) {
    return iconMarkup;
  }

  const host = document.createElement('div');
  const root = createRoot(host);

  flushSync(() =>
    root.render(
      <ThemeProvider colorScheme="light">
        {ICON_NAMES.map((name) => (
          <span key={name} data-icon={name}>
            {createElement(ICONS[name] as IconComponent, { size: 16 })}
          </span>
        ))}
      </ThemeProvider>,
    ),
  );

  iconMarkup = Object.fromEntries(
    [...host.querySelectorAll('[data-icon]')].map((element) => [
      element.getAttribute('data-icon') ?? '',
      element.innerHTML,
    ]),
  );
  root.unmount();

  return iconMarkup;
};

export const MADE_OF_EVENT = 'made-of/result';
const PIECES_EVENT = 'made-of/pieces';
const HIGHLIGHT_EVENT = 'made-of/highlight';
const OVERLAY_ID = 'made-of-overlay';

type Piece = {
  tier: string;
  category: string;
  name: string;
  part: string;
  className: string;
};

const CLASS_INDEX = new Map<string, Piece>();
const INDEXED_DIRECTORIES = new Set<string>();
const DIRECTORY = /src\/(primitives|components)\/([\w-]+)\/(\w+)\//;

// Loading every style module at once would change the order of the styles in
// the page. Only the directories the story's component already imports are
// read: their styles are in the page anyway.
const indexStyles = async (directory: string) => {
  if (INDEXED_DIRECTORIES.has(directory)) {
    return;
  }

  INDEXED_DIRECTORIES.add(directory);

  await Promise.all(
    Object.entries(STYLE_MODULES)
      .filter(([path]) => path.startsWith(directory))
      .map(async ([path, load]) => {
        const match = path.match(DIRECTORY);
        const classes = await load();

        if (match === null) {
          return;
        }

        const [, tier = '', category = '', name = ''] = match;

        for (const [part, value] of Object.entries(classes)) {
          for (const className of String(value).split(' ')) {
            CLASS_INDEX.set(className, {
              tier,
              category,
              name,
              part,
              className,
            });
          }
        }
      }),
  );
};

const indexImportedStyles = async (directory: string, seen: Set<string>) => {
  if (seen.has(directory)) {
    return;
  }

  seen.add(directory);
  await indexStyles(directory);

  const sources = await Promise.all(
    Object.entries(SOURCES)
      .filter(([path]) => path.startsWith(directory))
      .map(([, load]) => load()),
  );

  await Promise.all(
    sources
      .flatMap((source) => [...source.matchAll(UI_IMPORT)])
      .filter(([, , , partName = '']) => /^[A-Z]/.test(partName))
      .map(([, tier = '', category = '', partName = '']) =>
        indexImportedStyles(`../src/${tier}/${category}/${partName}/`, seen),
      ),
  );
};

type Target = { name: string; part: string };

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');

// A prop belongs to the JSX element it is handed to: the nearest opening tag
// before its first use. Props left in the rest object follow the spread.
const findTargets = (source: string, propNames: string[]) => {
  const bodyStart = Math.max(source.indexOf('return'), 0);
  const body = source.slice(bodyStart);
  const tags = [...body.matchAll(/<([A-Z]\w*)(?:\.(\w+))?/g)];
  const targets: Record<string, Target> = {};

  for (const propName of propNames) {
    const escaped = escapeRegExp(propName);
    const index = [
      new RegExp(`\\{${escaped}\\}`),
      new RegExp(`(?<![\\w.-])${escaped}(?![\\w-]|\\s*=)`),
      /\{\.\.\.\w+\}/,
    ]
      .map((pattern) => body.search(pattern))
      .find((found) => found >= 0);

    if (index === undefined) {
      continue;
    }

    const tag = tags.filter((found) => (found.index ?? 0) < index).pop();

    if (tag !== undefined) {
      targets[propName] = { name: tag[1] ?? '', part: tag[2] ?? 'Root' };
    }
  }

  return targets;
};

type ItemField = { name: string; isOptional: boolean; type: string };

// For a prop typed as a list of items (options: SelectInputOption[]), reads
// the item type declared next to the component: what each item can carry.
const findItemShapes = (source: string) => {
  const shapes: Record<string, ItemField[]> = {};

  for (const list of source.matchAll(
    /(\w+)\??:\s*(?:readonly\s+)?(\w+)(?:<[^>]*>)?\[\]/g,
  )) {
    const [, propName = '', typeName = ''] = list;
    const declaration = source.match(
      new RegExp(`type ${typeName}\\b(?:<.*?>)?\\s*=\\s*\\{([^}]*)\\}`),
    );

    if (declaration === null) {
      continue;
    }

    shapes[propName] = [
      ...(declaration[1] ?? '').matchAll(/(\w+)(\?)?:\s*([^;]+);/g),
    ].map(([, name = '', optional, type = '']) => ({
      name,
      isOptional: optional === '?',
      type: type.trim(),
    }));
  }

  return shapes;
};

const collect = async (
  storyFile: string,
  propNames: string[],
  iconNames: Record<string, string>,
) => {
  const match = storyFile.match(
    /src\/(primitives|components)\/([\w-]+)\/(\w+)\//,
  );

  if (match === null) {
    return null;
  }

  const [, tier = '', category = '', name = ''] = match;
  const directory = `../src/${tier}/${category}/${name}/`;
  const parts = new Map<
    string,
    { tier: string; category: string; name: string; stylesOnly: boolean }
  >();
  const baseUi = new Set<string>();
  let targets: Record<string, Target> = {};
  const sources: string[] = [];

  await Promise.all(
    Object.entries(SOURCES)
      .filter(([path]) => path.startsWith(directory))
      .map(async ([path, load]) => {
        const source = await load();

        sources.push(source);

        if (path === `${directory}${name}.tsx`) {
          targets = findTargets(source, propNames);
        }

        for (const found of source.matchAll(UI_IMPORT)) {
          const [, partTier = '', partCategory = '', partName = '', rest = ''] =
            found;

          if (partTier === tier && partName === name) {
            continue;
          }

          if (
            !/^[A-Z]/.test(partName) ||
            /^(types|internal\/types)\//.test(rest)
          ) {
            continue;
          }

          const key = `${partTier}/${partCategory}/${partName}`;
          const isStyles = rest.endsWith('.scss');
          const previous = parts.get(key);

          parts.set(key, {
            tier: partTier,
            category: partCategory,
            name: partName,
            stylesOnly: isStyles && (previous?.stylesOnly ?? true),
          });
        }

        for (const found of source.matchAll(BASE_UI_IMPORT)) {
          baseUi.add(found[1] ?? '');
        }
      }),
  );

  await indexImportedStyles(directory, new Set());

  return {
    tier,
    category,
    name,
    parts: [...parts.values()].sort((a, b) => a.name.localeCompare(b.name)),
    baseUi: [...baseUi].sort(),
    targets,
    iconNames,
    itemShapes: findItemShapes(sources.join('\n')),
  };
};

const isInsideOverlay = (element: Element) =>
  element.closest(`#${OVERLAY_ID}`) !== null;

const scanPieces = () => {
  const found = new Map<string, Piece>();

  for (const element of document.body.querySelectorAll('[class]')) {
    if (isInsideOverlay(element)) {
      continue;
    }

    for (const className of element.classList) {
      const piece = CLASS_INDEX.get(className);

      if (piece !== undefined) {
        found.set(className, piece);
      }
    }
  }

  return [...found.values()];
};

type Highlight = { outlined: string[]; labeled: string[] };

let highlight: Highlight = { outlined: [], labeled: [] };

const drawOverlay = () => {
  document.getElementById(OVERLAY_ID)?.remove();

  const classNames = [
    ...new Set([...highlight.outlined, ...highlight.labeled]),
  ];

  if (classNames.length === 0) {
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = OVERLAY_ID;
  overlay.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:2147483647';

  for (const className of classNames) {
    const piece = CLASS_INDEX.get(className);
    const isLabeled = highlight.labeled.includes(className);

    for (const element of document.body.getElementsByClassName(className)) {
      const rect = element.getBoundingClientRect();

      if (rect.width === 0 || rect.height === 0) {
        continue;
      }

      const box = document.createElement('div');
      box.style.cssText = `position:absolute;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;box-sizing:border-box;outline:1px ${isLabeled ? 'solid' : 'dashed'} #e5484d;${isLabeled ? 'background:rgba(229,72,77,0.08)' : ''}`;

      if (isLabeled) {
        const label = document.createElement('span');
        label.textContent = `${piece?.name ?? ''} · ${piece?.part ?? ''}`;
        label.style.cssText =
          'position:absolute;left:0;bottom:100%;background:#e5484d;color:#fff;font:10px/14px Inter,sans-serif;padding:0 4px;white-space:nowrap';
        box.appendChild(label);
      }

      overlay.appendChild(box);
    }
  }

  document.body.appendChild(overlay);
};

let isListening = false;
let scanTimer: ReturnType<typeof setTimeout> | undefined;

const emitPieces = () => {
  addons.getChannel().emit(PIECES_EVENT, scanPieces());
  drawOverlay();
};

const listen = () => {
  if (isListening) {
    return;
  }

  isListening = true;

  addons.getChannel().on(ICONS_REQUEST, () => {
    addons.getChannel().emit(ICONS_EVENT, renderIcons());
  });
  addons.getChannel().on(HIGHLIGHT_EVENT, (payload: Highlight) => {
    highlight = payload;
    drawOverlay();
  });

  new MutationObserver((mutations) => {
    const isOwnChange = mutations.every(
      (mutation) =>
        mutation.target instanceof Element && isInsideOverlay(mutation.target),
    );
    const isOverlaySwap = mutations.every((mutation) =>
      [...mutation.addedNodes, ...mutation.removedNodes].every(
        (node) => node instanceof Element && node.id === OVERLAY_ID,
      ),
    );

    if (isOwnChange || isOverlaySwap) {
      return;
    }

    clearTimeout(scanTimer);
    scanTimer = setTimeout(emitPieces, 150);
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
  });
};

export const madeOfDecorator: Decorator = (Story, context) => {
  const storyFile = String(context.parameters.fileName ?? '');

  listen();

  const iconNames = Object.fromEntries(
    Object.entries(context.args).flatMap(([name, value]) => {
      const iconName = isIconProp(name) ? iconNameOf(value) : undefined;

      return iconName === undefined ? [] : [[name, iconName]];
    }),
  );

  void collect(storyFile, Object.keys(context.argTypes), iconNames).then(
    (result) => {
      addons.getChannel().emit(MADE_OF_EVENT, { storyId: context.id, result });
      setTimeout(emitPieces, 300);
    },
  );

  const withIcons = Object.fromEntries(
    Object.entries(context.args).map(([name, value]) => {
      const Icon =
        isIconProp(name) && typeof value === 'string'
          ? ICONS[value]
          : undefined;
      const wantsComponent = JSON.stringify(
        context.argTypes[name]?.type ?? {},
      ).includes('IconComponent');

      return [
        name,
        Icon === undefined
          ? value
          : wantsComponent
            ? Icon
            : createElement(Icon),
      ];
    }),
  );

  // A component reads defaultValue, and whether value is set at all, only when
  // it mounts: changing either from the panel has to mount it again.
  const mountKey = JSON.stringify([
    context.args.value === undefined || context.args.value === null,
    context.args.defaultValue,
  ]);

  const hasPickedIcon = Object.entries(context.args).some(
    ([name, value]) => withIcons[name] !== value,
  );

  // Stories run untouched unless the panel picked an icon by name.
  return (
    <Fragment key={mountKey}>
      {hasPickedIcon ? Story({ args: withIcons }) : <Story />}
    </Fragment>
  );
};
