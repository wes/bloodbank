# bloodbank, fully in Blood: build the crawler/server binary with the
# pinned toolchain, ship just the binary and static assets.

FROM debian:trixie-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates clang lld git && rm -rf /var/lib/apt/lists/*

ARG BLOOD_VERSION=0.0.28
# Official SHA256SUMS.txt values per arch (jokku builds x86_64; override both
# args to build elsewhere, e.g. BLOOD_ARCH=arm64).
ARG BLOOD_ARCH=x86_64
ARG BLOOD_SHA256=6722f48ec0407017595c0539682077132385607710f1657e3766884a6483365b
RUN curl -fsSLo /tmp/blood.tar.gz "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/blood-${BLOOD_VERSION}-linux-${BLOOD_ARCH}.tar.gz" \
	&& echo "${BLOOD_SHA256}  /tmp/blood.tar.gz" | sha256sum -c - \
	&& mkdir -p "/opt/blood/v${BLOOD_VERSION}" \
	&& tar -xzf /tmp/blood.tar.gz -C "/opt/blood/v${BLOOD_VERSION}" \
	&& ln -s "v${BLOOD_VERSION}" /opt/blood/current \
	&& rm /tmp/blood.tar.gz
ENV PATH="/opt/blood/current:${PATH}" BLOOD_CC=clang

WORKDIR /src
COPY crawler/ ./
RUN blood build --release -o /out/bloodbank

FROM debian:trixie-slim
# git + gh for the in-container recrawl loop (gh reads GITHUB_TOKEN/GH_TOKEN).
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates git gh && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /out/bloodbank ./bloodbank
COPY crawler/static ./static
COPY entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh
# Runs as root like the Node image it replaces: the jokku data volume
# WAL sidecars (-shm/-wal) must be writable for bsqlite's reader.
ENV PORT=3000 BLOODBANK_CACHE=/tmp/bloodbank-cache
EXPOSE 3000
CMD ["/app/entrypoint.sh"]
