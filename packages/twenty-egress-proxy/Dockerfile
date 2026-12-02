# Build from the repository root: docker build -f packages/twenty-egress-proxy/Dockerfile .

FROM node:26.13.1-alpine3.23@sha256:39d8c143e60e99ae98f014bebea1e72fc96d3c9bdf9504bc3a27af5c05bfa39f AS build

# Node 26 images no longer bundle Yarn; run the release pinned in .yarnrc.yml.
RUN printf '%s\n' '#!/bin/sh' 'exec node "/app/$(sed -n "s/^yarnPath: //p" /app/.yarnrc.yml)" "$@"' \
      > /usr/local/bin/yarn && \
    chmod +x /usr/local/bin/yarn

WORKDIR /app

COPY ./package.json ./yarn.lock ./.yarnrc.yml ./tsconfig.base.json ./nx.json /app/
COPY ./.yarn/releases /app/.yarn/releases
COPY ./.yarn/patches /app/.yarn/patches
COPY ./packages/twenty-shared/package.json /app/packages/twenty-shared/
COPY ./packages/twenty-egress-proxy/package.json /app/packages/twenty-egress-proxy/

RUN yarn workspaces focus twenty-monorepo twenty-shared twenty-egress-proxy && yarn cache clean

COPY ./packages/twenty-shared /app/packages/twenty-shared
COPY ./packages/twenty-egress-proxy /app/packages/twenty-egress-proxy

RUN npx nx build twenty-egress-proxy


FROM node:26.13.1-alpine3.23@sha256:39d8c143e60e99ae98f014bebea1e72fc96d3c9bdf9504bc3a27af5c05bfa39f

COPY --from=build /app/packages/twenty-egress-proxy/dist/main.mjs /app/main.mjs

USER node
EXPOSE 3128
CMD ["node", "/app/main.mjs"]
