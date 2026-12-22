import React, { useRef, useState } from 'react';
import { AddonPanel } from 'storybook/internal/components';
import {
  addons,
  types,
  useAddonState,
  useArgs,
  useArgTypes,
  useStorybookApi,
} from 'storybook/manager-api';
import { useTheme } from 'storybook/theming';

// Prototype: a "Made of" panel next to Controls. Lists what the component is
// built from, read from its imports, and the pieces each part renders. Hover a
// line to outline it on the live component. Each part lists the props it
// receives, with the real control: only what the code allows.
const ADDON_ID = 'twenty/made-of';
const PIECES_ID = 'twenty/made-of/pieces';
const EVENT = 'made-of/result';
const PIECES_EVENT = 'made-of/pieces';
const HIGHLIGHT_EVENT = 'made-of/highlight';
const ICONS_ID = 'twenty/made-of/icons';
const ICONS_REQUEST = 'made-of/icons-request';
const ICONS_EVENT = 'made-of/icons';

type Part = {
  tier: string;
  category: string;
  name: string;
  stylesOnly: boolean;
};
type Piece = {
  tier: string;
  category: string;
  name: string;
  part: string;
  className: string;
};
type MadeOf = {
  storyId: string;
  result: {
    tier: string;
    category: string;
    name: string;
    parts: Part[];
    baseUi: string[];
    targets: Record<string, { name: string; part: string }>;
    iconNames?: Record<string, string>;
    itemShapes?: Record<
      string,
      { name: string; isOptional: boolean; type: string }[]
    >;
  } | null;
};

type Highlight = { outlined: string[]; labeled: string[] };
type ArgType = {
  control?: { type?: string; labels?: Record<string, string> } | string | false;
  options?: readonly unknown[];
  type?: { name?: string; required?: boolean };
  table?: { disable?: boolean };
};

const Switch = ({
  isOn,
  label,
  onToggle,
}: {
  isOn: boolean;
  label: string;
  onToggle: () => void;
}) => {
  const theme = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      onClick={onToggle}
      style={{
        background: isOn ? theme.color.secondary : theme.appBorderColor,
        border: 0,
        borderRadius: 8,
        cursor: 'pointer',
        flexShrink: 0,
        height: 16,
        padding: 2,
        width: 28,
      }}
    >
      <span
        style={{
          background: '#fff',
          borderRadius: 6,
          display: 'block',
          height: 12,
          marginLeft: isOn ? 12 : 0,
          transition: 'margin-left 120ms ease-out',
          width: 12,
        }}
      />
    </button>
  );
};

// Order of a part's rows: what it says, what it holds, how it looks, its states.
const GROUPS = [
  'Fill in',
  'Content',
  'Choose',
  'Turn on or off',
  'For developers',
] as const;
type Group = (typeof GROUPS)[number];
// Props that change nothing on screen: wiring, identifiers, escape hatches.
const DEVELOPER_PROPS =
  /^(on[A-Z].*|name|id|value|className|style|render|nativeButton|focusableWhenDisabled|shortcutJoinLabel|ref|key|form|aria-.*|data-.*)$/;

// The panel speaks to a designer: a prop shows under the word a designer would
// use, its code name only on hover. Unknown props fall back to spaced words.
const DESIGNER_LABELS: Record<string, string> = {
  children: 'Text',
  label: 'Label',
  description: 'Help text',
  error: 'Error message',
  placeholder: 'Placeholder',
  defaultValue: 'Selected option',
  options: 'Options',
  startIcon: 'Icon before the text',
  endIcon: 'Icon after the text',
  variant: 'Style',
  size: 'Size',
  color: 'Color',
  fullWidth: 'Full width',
  elevated: 'Shadow',
  loading: 'Loading',
  loadingPosition: 'Spinner position',
  disabled: 'Disabled',
  shortcut: 'Keyboard shortcut',
};
const VALUE_LABELS: Record<string, string> = {
  sm: 'Small',
  md: 'Medium',
  lg: 'Large',
  xl: 'Extra large',
};
// A setting that only shows once another one is on.
const DEPENDS_ON: Record<string, string> = {
  loadingPosition: 'loading',
  shortcutJoinLabel: 'shortcut',
};

const spaced = (name: string) => {
  const words = name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

  return words.charAt(0).toUpperCase() + words.slice(1);
};
const designerLabel = (propName: string) =>
  DESIGNER_LABELS[propName] ?? spaced(propName);
const valueLabel = (value: string) => VALUE_LABELS[value] ?? spaced(value);

// What each field of a list item does, in words. Unknown fields show bare.
const ITEM_FIELD_HINTS: Record<string, string> = {
  label: 'shown in the menu',
  value: 'kept when chosen',
  disabled: 'greyed out',
};

const controlKind = (argType: ArgType, value: unknown) => {
  const control =
    typeof argType.control === 'object' ? argType.control?.type : undefined;
  const typeName = argType.type?.name;

  if (argType.control === false) {
    return 'code';
  }
  if (control === 'boolean' || typeName === 'boolean') {
    return 'boolean';
  }
  if (Array.isArray(argType.options)) {
    return 'choice';
  }
  if (control === 'number' || typeName === 'number') {
    return 'number';
  }
  if (
    control === 'text' ||
    typeName === 'string' ||
    typeof value === 'string'
  ) {
    return 'text';
  }

  return 'code';
};

const isIconProp = (propName: string) => /icon$/i.test(propName);

const isChosen = (value: unknown) =>
  value !== undefined && value !== null && value !== '';

const lowerFirst = (value: string) =>
  value.charAt(0).toLowerCase() + value.slice(1);

const MadeOfPanel = () => {
  const theme = useTheme();
  const [state] = useAddonState<MadeOf | null>(ADDON_ID, null);
  const [pieces] = useAddonState<Piece[]>(PIECES_ID, []);
  const [args, updateArgs] = useArgs();
  const argTypes = useArgTypes() as Record<string, ArgType>;
  const lastValues = useRef<Record<string, unknown>>({});
  const [isShowingAll, setIsShowingAll] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [icons] = useAddonState<Record<string, string>>(ICONS_ID, {});
  const [openGallery, setOpenGallery] = useState<string | null>(null);
  const [iconQuery, setIconQuery] = useState('');
  const api = useStorybookApi();
  const result = state?.result;

  if (result === null || result === undefined) {
    return <div style={{ padding: 16 }}>No source found for this story.</div>;
  }

  const muted = theme.textMutedColor;
  const border = `1px solid ${theme.appBorderColor}`;
  const allClassNames = pieces.map((piece) => piece.className);
  const emitHighlight = (isAll: boolean, labeled: string[]) => {
    const payload: Highlight = {
      outlined: isAll ? allClassNames : [],
      labeled,
    };
    api.emit(HIGHLIGHT_EVENT, payload);
  };
  const enter = (key: string, classNames: string[]) => {
    setHovered(key);
    emitHighlight(isShowingAll, classNames);
  };
  const leave = () => {
    setHovered(null);
    emitHighlight(isShowingAll, []);
  };

  const openPart = (part: Part) => {
    const prefix = `./src/${part.tier}/${part.category}/${part.name}/__stories__/`;
    const entries = Object.values(api.getIndex()?.entries ?? {}).filter(
      (entry) =>
        entry.type === 'story' &&
        entry.importPath.startsWith(prefix) &&
        !entry.importPath.includes('.interactions.') &&
        !entry.importPath.includes('.portals.'),
    );
    const target =
      entries.find((entry) => entry.name === 'Display') ?? entries[0];

    if (target !== undefined) {
      emitHighlight(false, []);
      api.selectStory(target.id);
    }
  };

  const classNamesOf = (name: string, part?: string) =>
    pieces
      .filter(
        (piece) =>
          piece.name === name &&
          (part === undefined || piece.part === lowerFirst(part)),
      )
      .map((piece) => piece.className);

  const partNames = new Set(result.parts.map((part) => part.name));
  const propNames = Object.keys(argTypes).filter(
    (propName) => argTypes[propName]?.table?.disable !== true,
  );
  const propsOf = (name: string) =>
    propNames.filter((propName) => {
      const target = result.targets?.[propName]?.name;

      return name === result.name
        ? target === undefined || !partNames.has(target)
        : target === name;
    });

  const sections: { name: string; tag: string; part?: Part }[] = [
    ...result.parts.map((part) => ({
      name: part.name,
      tag: `${part.tier === 'primitives' ? 'Primitive' : 'Component'}${
        part.stylesOnly ? ' · styles only' : ''
      }`,
      part,
    })),
  ];

  const partList = result.parts.map((part) => part.name).join(' + ');

  const lineStyle = {
    alignItems: 'center',
    display: 'flex',
    gap: 8,
    justifyContent: 'space-between',
    minHeight: 28,
    padding: '0 16px',
  } as const;
  const fieldStyle = {
    background: theme.input.background,
    border: `1px solid ${theme.input.border}`,
    borderRadius: 4,
    color: theme.input.color,
    font: 'inherit',
    fontSize: 12,
    height: 24,
    padding: '0 6px',
  } as const;

  // A list of items is content handed over by the app, not a setting: shown
  // read-only, with what the code lets each item carry.
  const renderItems = (propName: string) => {
    const value = args[propName];

    if (!Array.isArray(value)) {
      return null;
    }

    const items = value as { label?: unknown; disabled?: boolean }[];

    if (!items.every((item) => typeof item?.label === 'string')) {
      return null;
    }

    const declared = (result.itemShapes?.[propName] ?? []).map(
      (field) => field.name,
    );
    const columns = [
      ...new Set([
        'label',
        ...declared,
        ...items.flatMap((item) => Object.keys(item)),
      ]),
    ];
    const cell = (cellValue: unknown) =>
      cellValue === true
        ? 'yes'
        : cellValue === undefined || cellValue === null || cellValue === false
          ? '–'
          : String(cellValue);
    const cellStyle = { alignSelf: 'center', padding: '6px 0' } as const;

    return (
      <div
        style={{
          columnGap: 16,
          display: 'grid',
          gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
          padding: '0 16px 0 32px',
        }}
      >
        {columns.map((column) => (
          <span
            key={column}
            style={{
              ...cellStyle,
              alignSelf: 'start',
              color: muted,
              fontSize: 11,
            }}
          >
            {column}
            <br />
            {ITEM_FIELD_HINTS[column] ?? ''}
          </span>
        ))}
        {items.flatMap((item) =>
          columns.map((column) => (
            <span
              key={`${String(item.label)}/${column}`}
              style={{
                ...cellStyle,
                color:
                  column === 'label' && item.disabled !== true
                    ? 'inherit'
                    : muted,
                fontFamily: column === 'value' ? 'monospace' : 'inherit',
                fontSize: column === 'label' ? 13 : 12,
              }}
            >
              {cell((item as Record<string, unknown>)[column])}
            </span>
          )),
        )}
      </div>
    );
  };

  const renderGallery = (propName: string) => {
    const names = Object.keys(icons).filter((name) =>
      name.toLowerCase().includes(iconQuery.toLowerCase()),
    );

    return (
      <div style={{ padding: '4px 16px 8px' }}>
        <input
          aria-label="Search icons"
          placeholder={`Search ${Object.keys(icons).length} icons`}
          value={iconQuery}
          onChange={(event) => setIconQuery(event.target.value)}
          style={{ ...fieldStyle, boxSizing: 'border-box', width: '100%' }}
        />
        <div
          style={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: 'repeat(auto-fill, 28px)',
            marginTop: 8,
            maxHeight: 180,
            overflowY: 'auto',
          }}
        >
          {names.map((name) => (
            <button
              key={name}
              type="button"
              title={name.replace(/^Icon/, '')}
              aria-label={name.replace(/^Icon/, '')}
              onClick={() => updateArgs({ [propName]: name })}
              style={{
                alignItems: 'center',
                background:
                  args[propName] === name ||
                  result.iconNames?.[propName] === name
                    ? theme.background.hoverable
                    : 'transparent',
                border: 0,
                borderRadius: 4,
                color: 'inherit',
                cursor: 'pointer',
                display: 'flex',
                height: 28,
                justifyContent: 'center',
                padding: 0,
                width: 28,
              }}
              dangerouslySetInnerHTML={{ __html: icons[name] ?? '' }}
            />
          ))}
        </div>
      </div>
    );
  };

  const renderControl = (propName: string) => {
    const argType = argTypes[propName] ?? {};
    const value = args[propName];
    const kind = controlKind(argType, value ?? lastValues.current[propName]);
    const isEvent =
      argType.type?.name === 'function' || /^on[A-Z]/.test(propName);
    const isRequired = argType.type?.required === true;
    const isSet = value !== undefined && value !== null;
    const toggle = (fallback: unknown) => {
      if (isSet) {
        lastValues.current[propName] = value;
        updateArgs({ [propName]: undefined });
      } else {
        updateArgs({ [propName]: lastValues.current[propName] ?? fallback });
      }
    };

    if (isIconProp(propName) && Array.isArray(argType.options)) {
      const iconName =
        typeof value === 'string' ? value : result.iconNames?.[propName];

      return (
        <span style={{ alignItems: 'center', display: 'flex', gap: 8 }}>
          {isSet && (
            <button
              type="button"
              aria-label={`Change ${propName}`}
              aria-expanded={openGallery === propName}
              onClick={() => {
                setIconQuery('');
                setOpenGallery(openGallery === propName ? null : propName);
              }}
              style={{
                ...fieldStyle,
                alignItems: 'center',
                cursor: 'pointer',
                display: 'inline-flex',
                gap: 6,
              }}
            >
              <span
                style={{ display: 'inline-flex' }}
                dangerouslySetInnerHTML={{
                  __html: icons[iconName ?? ''] ?? '',
                }}
              />
              {iconName?.replace(/^Icon/, '') ?? 'set in the story'}
            </button>
          )}
          <Switch
            isOn={isSet}
            label={`Show ${propName}`}
            onToggle={() => {
              setOpenGallery(null);

              if (isSet) {
                lastValues.current[propName] = iconName ?? 'IconPlus';
                updateArgs({ [propName]: undefined });
              } else {
                updateArgs({
                  [propName]: lastValues.current[propName] ?? 'IconPlus',
                });
              }
            }}
          />
        </span>
      );
    }

    if (kind === 'boolean') {
      return (
        <Switch
          isOn={value === true}
          label={propName}
          onToggle={() => updateArgs({ [propName]: value !== true })}
        />
      );
    }

    if (kind === 'choice') {
      return (
        <select
          aria-label={propName}
          value={isSet ? String(value) : ''}
          onChange={(event) =>
            updateArgs({
              [propName]:
                event.target.value === '' ? undefined : event.target.value,
            })
          }
          style={fieldStyle}
        >
          {!isRequired && (
            <option value="">
              {propName === 'defaultValue' ? 'None' : 'Default'}
            </option>
          )}
          {(argType.options ?? []).map((option) => (
            <option key={String(option)} value={String(option)}>
              {(typeof argType.control === 'object'
                ? argType.control?.labels?.[String(option)]
                : undefined) ?? valueLabel(String(option))}
            </option>
          ))}
        </select>
      );
    }

    if (kind === 'text' || kind === 'number') {
      return (
        <span style={{ alignItems: 'center', display: 'flex', gap: 8 }}>
          {isSet && (
            <input
              aria-label={propName}
              type={kind === 'number' ? 'number' : 'text'}
              value={String(value)}
              onChange={(event) =>
                updateArgs({
                  [propName]:
                    kind === 'number'
                      ? Number(event.target.value)
                      : event.target.value,
                })
              }
              style={{ ...fieldStyle, width: 160 }}
            />
          )}
          {!isRequired && (
            <Switch
              isOn={isSet}
              label={`Use ${propName}`}
              onToggle={() =>
                toggle(kind === 'number' ? 0 : designerLabel(propName))
              }
            />
          )}
        </span>
      );
    }

    return (
      <span style={{ color: muted, fontSize: 11 }}>
        {isEvent
          ? 'event'
          : Array.isArray(value)
            ? `${value.length} examples · the app provides them`
            : isSet
              ? 'set in code'
              : 'not set'}
      </span>
    );
  };

  const groupOf = (propName: string): Group => {
    const argType = argTypes[propName] ?? {};
    const value = args[propName];
    const kind = controlKind(argType, value ?? lastValues.current[propName]);
    const isItemList =
      Array.isArray(value) &&
      value.every((item) => typeof item?.label === 'string');

    if (
      DEVELOPER_PROPS.test(propName) ||
      argType.type?.name === 'function' ||
      (kind === 'code' && !isItemList)
    ) {
      return 'For developers';
    }
    if (isItemList || isIconProp(propName)) {
      return 'Content';
    }
    if (kind === 'boolean') {
      return 'Turn on or off';
    }

    return kind === 'choice' ? 'Choose' : 'Fill in';
  };

  const renderRow = (sectionName: string, propName: string) => {
    const target = result.targets?.[propName];
    const key = `${sectionName}/${propName}`;
    const isForDevelopers = groupOf(propName) === 'For developers';
    const dependency = DEPENDS_ON[propName];
    const isWaiting =
      (dependency !== undefined && !isChosen(args[dependency])) ||
      (propName === 'placeholder' &&
        (isChosen(args.value) || isChosen(args.defaultValue)));
    const waitingFor =
      propName === 'placeholder'
        ? 'Shows only while no option is selected'
        : `Only when ${designerLabel(dependency ?? '')} is on`;

    return (
      <React.Fragment key={key}>
        <div
          style={{
            ...lineStyle,
            background:
              hovered === key ? theme.background.hoverable : 'transparent',
          }}
          onMouseEnter={() =>
            enter(
              key,
              target === undefined
                ? classNamesOf(sectionName)
                : classNamesOf(target.name, target.part),
            )
          }
          onMouseLeave={leave}
        >
          <span style={{ opacity: isWaiting ? 0.5 : 1 }}>
            {isForDevelopers ? (
              <code style={{ fontSize: 12 }}>{propName}</code>
            ) : (
              designerLabel(propName)
            )}
            {!isForDevelopers && hovered === key && (
              <code style={{ color: muted, fontSize: 11, marginLeft: 8 }}>
                {propName}
              </code>
            )}
          </span>
          {isWaiting ? (
            <span style={{ color: muted, fontSize: 11 }}>{waitingFor}</span>
          ) : (
            renderControl(propName)
          )}
        </div>
        {renderItems(propName)}
        {openGallery === propName && renderGallery(propName)}
      </React.Fragment>
    );
  };

  const designerProps = (name: string) =>
    propsOf(name).filter((propName) => groupOf(propName) !== 'For developers');
  const emptyParts = result.parts.filter(
    (part) => designerProps(part.name).length === 0,
  );
  const filledSections = sections.filter(
    (section) => designerProps(section.name).length > 0,
  );

  if (propsOf(result.name).length > 0) {
    filledSections.unshift({ name: result.name, tag: '' });
  }

  return (
    <div style={{ fontSize: 13, paddingBottom: 16 }}>
      <div
        style={{ ...lineStyle, minHeight: 40, paddingTop: 8 }}
        onMouseEnter={() => enter(result.name, classNamesOf(result.name))}
        onMouseLeave={leave}
      >
        <span style={{ fontSize: 14, fontWeight: 600 }}>{result.name}</span>
        <span style={{ color: muted, fontSize: 11 }}>
          {result.tier === 'primitives' ? 'Primitive' : 'Component'}
          {partList === ''
            ? ' · built from scratch'
            : ` · assembles ${partList}`}
        </span>
      </div>
      <div style={{ ...lineStyle, borderBottom: border, minHeight: 36 }}>
        <span>Outline every piece</span>
        <Switch
          isOn={isShowingAll}
          label="Outline every piece"
          onToggle={() => {
            setIsShowingAll(!isShowingAll);
            emitHighlight(!isShowingAll, []);
          }}
        />
      </div>
      {filledSections.map((section) => {
        const part = section.part;
        const sectionProps = propsOf(section.name);

        return (
          <div
            key={section.name}
            style={{ borderBottom: border, padding: '8px 0' }}
          >
            <div
              style={{
                ...lineStyle,
                background:
                  hovered === section.name
                    ? theme.background.hoverable
                    : 'transparent',
                display: section.name === result.name ? 'none' : 'flex',
              }}
              onMouseEnter={() =>
                enter(section.name, classNamesOf(section.name))
              }
              onMouseLeave={leave}
            >
              {part === undefined ? (
                <span style={{ fontWeight: 600 }}>{section.name}</span>
              ) : (
                <button
                  type="button"
                  title="Open its story"
                  onClick={() => openPart(part)}
                  style={{
                    background: 'none',
                    border: 0,
                    color: theme.color.secondary,
                    cursor: 'pointer',
                    font: 'inherit',
                    fontWeight: 600,
                    padding: 0,
                  }}
                >
                  {section.name}
                </button>
              )}
              <span style={{ color: muted, fontSize: 11 }}>{section.tag}</span>
            </div>
            {GROUPS.map((group) => {
              const groupProps = sectionProps.filter(
                (propName) => groupOf(propName) === group,
              );

              if (groupProps.length === 0) {
                return null;
              }

              const rows = groupProps
                .filter(
                  (propName) =>
                    group === 'For developers' ||
                    !sectionProps.includes(DEPENDS_ON[propName] ?? ''),
                )
                .flatMap((propName) => [
                  propName,
                  ...sectionProps.filter(
                    (other) =>
                      group !== 'For developers' &&
                      DEPENDS_ON[other] === propName,
                  ),
                ])
                .map((propName) => renderRow(section.name, propName));

              return group === 'For developers' ? (
                <details key={group}>
                  <summary
                    style={{
                      ...lineStyle,
                      color: muted,
                      cursor: 'pointer',
                      display: 'list-item',
                      fontSize: 11,
                      lineHeight: '28px',
                      marginLeft: 16,
                      padding: 0,
                    }}
                  >
                    {group} · {groupProps.length}
                  </summary>
                  {rows}
                </details>
              ) : (
                <div key={group}>{rows}</div>
              );
            })}
            {sectionProps.length === 0 && (
              <div style={{ ...lineStyle, color: muted }}>
                No option of its own
              </div>
            )}
          </div>
        );
      })}
      {emptyParts.length > 0 && (
        <div
          style={{
            ...lineStyle,
            borderBottom: border,
            justifyContent: 'flex-start',
            minHeight: 40,
          }}
        >
          <span style={{ color: muted }}>Also uses, nothing to set</span>
          {emptyParts.map((part) => (
            <button
              key={part.name}
              type="button"
              title="Open its story"
              onClick={() => openPart(part)}
              onMouseEnter={() => enter(part.name, classNamesOf(part.name))}
              onMouseLeave={leave}
              style={{
                background: 'none',
                border: 0,
                color: theme.color.secondary,
                cursor: 'pointer',
                font: 'inherit',
                padding: 0,
              }}
            >
              {part.name}
            </button>
          ))}
        </div>
      )}
      {result.baseUi.length > 0 && (
        <div style={{ padding: '8px 0' }}>
          <div style={lineStyle}>
            <span style={{ fontWeight: 600 }}>Base UI</span>
            <span style={{ color: muted, fontSize: 11 }}>Library</span>
          </div>
          {result.baseUi.map((name) => (
            <div key={name} style={lineStyle}>
              {name}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

addons.setConfig({ panelPosition: 'right' });

addons.register(ADDON_ID, (api) => {
  api.getChannel()?.on(EVENT, (payload: MadeOf) => {
    void api.setAddonState(ADDON_ID, payload);
  });
  api.getChannel()?.on(ICONS_EVENT, (payload: Record<string, string>) => {
    void api.setAddonState(ICONS_ID, payload);
  });
  api.getChannel()?.once(EVENT, () => api.emit(ICONS_REQUEST));
  api.getChannel()?.on(PIECES_EVENT, (payload: Piece[]) => {
    void api.setAddonState(PIECES_ID, payload);
  });

  addons.add(`${ADDON_ID}/panel`, {
    type: types.PANEL,
    title: 'Made of',
    render: ({ active }) => (
      <AddonPanel active={Boolean(active)}>
        <MadeOfPanel />
      </AddonPanel>
    ),
  });
});
