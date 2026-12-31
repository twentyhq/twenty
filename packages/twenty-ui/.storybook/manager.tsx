import React, { useCallback, useState } from 'react';
import { STORY_RENDERED } from 'storybook/internal/core-events';
import { AddonPanel } from 'storybook/internal/components';
import { HIGHLIGHT, REMOVE_HIGHLIGHT } from 'storybook/highlight';
import {
  addons,
  types,
  useChannel,
  useStorybookApi,
  useStorybookState,
} from 'storybook/manager-api';
import { styled, useTheme } from 'storybook/theming';

import { isDefined } from '../src/utilities/utils/isDefined';
import {
  ADDON_ID,
  getPrimitiveHighlightSelector,
  INSPECT,
  type Inspection,
  RESULT,
} from './madeOf';

const Panel = styled.div(({ theme }) => ({
  padding: 16,
  '& > button:first-of-type': { marginTop: 10 },
  fontSize: theme.typography.size.s2,
  color: theme.color.defaultText,
}));

const Row = styled.button(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  width: '100%',
  padding: '10px 8px',
  background: 'transparent',
  border: 0,
  borderBottom: `1px solid ${theme.appBorderColor}`,
  color: 'inherit',
  font: 'inherit',
  cursor: 'pointer',
  '&[aria-disabled=true]': { cursor: 'default' },
  '& > span': {
    fontSize: theme.typography.size.s1,
    color: theme.color.secondary,
  },
  '&:hover, &:focus-visible': {
    background: theme.background.hoverable,
    '& > span': { color: 'inherit' },
  },
}));

const MadeOfPanel = ({ storyId }: { storyId: string }) => {
  const api = useStorybookApi();
  const theme = useTheme();
  const [names, setNames] = useState<string[]>([]);

  useChannel({
    [STORY_RENDERED]: (id: string) => {
      if (id === storyId) {
        api.emit(INSPECT, id);
      }
    },
    [RESULT]: (result: Inspection) => {
      if (storyId === result.storyId) {
        setNames(result.primitives);
      }
    },
  });

  const clear = () => api.emit(REMOVE_HIGHLIGHT, ADDON_ID);

  const handlePanelRef = useCallback(
    (panel: HTMLDivElement | null) => {
      if (isDefined(panel)) {
        api.emit(INSPECT, storyId);
      } else {
        api.emit(INSPECT);
        api.emit(REMOVE_HIGHLIGHT, ADDON_ID);
      }
    },
    [api, storyId],
  );

  const stories = Object.values(api.getIndex()?.entries ?? {});

  return (
    <Panel ref={handlePanelRef}>
      {names.length
        ? 'Primitive styles in this story'
        : 'No primitive styles found in this story.'}
      {names.map((name) => {
        const display = stories.find(
          (entry) =>
            entry.type === 'story' &&
            entry.name === 'Display' &&
            entry.importPath.includes('/primitives/') &&
            entry.importPath.includes(`/${name}/`),
        );
        const highlight = () =>
          api.emit(HIGHLIGHT, {
            id: ADDON_ID,
            selectors: [getPrimitiveHighlightSelector(name)],
            styles: { outline: `2px solid ${theme.color.secondary}` },
          });

        const target = display?.id !== storyId ? display : undefined;

        return (
          <Row
            key={name}
            onMouseEnter={highlight}
            onMouseLeave={clear}
            onFocus={highlight}
            onBlur={clear}
            aria-disabled={!isDefined(target)}
            onClick={
              isDefined(target) ? () => api.selectStory(target.id) : undefined
            }
          >
            {name}
            {isDefined(target) && <span>Open story →</span>}
          </Row>
        );
      })}
    </Panel>
  );
};

const MadeOf = () => {
  const { storyId } = useStorybookState();
  return <MadeOfPanel key={storyId} storyId={storyId} />;
};

addons.register(ADDON_ID, () => {
  addons.add(`${ADDON_ID}/panel`, {
    type: types.PANEL,
    title: 'Made of',
    render: ({ active = false }) => (
      <AddonPanel active={active}>{active ? <MadeOf /> : <></>}</AddonPanel>
    ),
  });
});
