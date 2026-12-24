# Aircall

Logs [Aircall](https://aircall.io) phone calls in Twenty as **Calls**.

This version only declares the app. It does not connect to Aircall or log calls
yet.

## Development

```bash
yarn install
yarn lint
yarn typecheck
```

`yarn test` installs and then uninstalls the app, so set `TWENTY_API_URL` and
`TWENTY_API_KEY` to a disposable workspace. It needs the
[Twenty CLI](https://www.npmjs.com/package/twenty) installed globally, or
`TWENTY_CLI` set to its path.
