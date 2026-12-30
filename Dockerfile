# The catalogue. The source is mounted by compose.yaml. It is built, as a project is, because in
# development each page asks for a hundred files; with `make dev` it changes while one works.
FROM ghcr.io/pnpm/pnpm:12.31.0 AS pnpm

FROM node:26.15.1-trixie-slim
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1 \
    PNPM_CONFIG_STORE_DIR=/pnpm/store \
    CI=true
COPY --from=pnpm /opt/pnpm /usr/local/lib/pnpm
RUN ln -s /usr/local/lib/pnpm/pnpm /usr/local/bin/pnpm && pnpm --version
# A container that was stopped at once leaves a note that says that Astro is still running.
CMD ["sh", "-c", "rm -f catalogue/.astro/dev.json && pnpm install --frozen-lockfile && if [ \"$MODE\" = dev ]; then exec pnpm --filter catalogue dev --host 0.0.0.0 --port 47910; fi; pnpm build && HOST=0.0.0.0 PORT=47910 exec node catalogue/dist/server/entry.mjs"]
