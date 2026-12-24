import { FRONT_COMPONENT_MCP_APP_RUNTIME_PATH } from 'twenty-shared/application';

import { isHashedFrontendAsset } from 'src/engine/core-modules/frontend/utils/is-hashed-frontend-asset.util';

describe('isHashedFrontendAsset', () => {
  it.each([
    'assets/index-CbQbwz3g.js',
    'assets/DropdownMenuInnerSelect-CbQbwz3g.css',
  ])('accepts the content-hashed build file %s', (relativePath) => {
    expect(isHashedFrontendAsset(relativePath)).toBe(true);
  });

  it('rejects the front component runtime, which keeps the same name across builds', () => {
    expect(isHashedFrontendAsset(FRONT_COMPONENT_MCP_APP_RUNTIME_PATH)).toBe(
      false,
    );
  });

  it.each([
    'index.html',
    'manifest.json',
    'service-worker.js',
    'emojibase/en/data.json',
    'images/integrations/assets/logo.png',
  ])('rejects %s, which is outside the assets folder', (relativePath) => {
    expect(isHashedFrontendAsset(relativePath)).toBe(false);
  });
});
