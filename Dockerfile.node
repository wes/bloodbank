FROM node:22-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates xz-utils git clang lld && rm -rf /var/lib/apt/lists/*

# Blood toolchain for the playground — pinned version, checksum-verified,
# extracted directly (no remote script execution).
ARG BLOOD_VERSION=0.0.25
ARG BLOOD_SHA256=0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84
RUN curl -fsSLo /tmp/blood.tar.gz "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/blood-${BLOOD_VERSION}-linux-x86_64.tar.gz" \
	&& echo "${BLOOD_SHA256}  /tmp/blood.tar.gz" | sha256sum -c - \
	&& mkdir -p "/opt/blood/v${BLOOD_VERSION}" \
	&& tar -xzf /tmp/blood.tar.gz -C "/opt/blood/v${BLOOD_VERSION}" \
	&& ln -s "v${BLOOD_VERSION}" /opt/blood/current \
	&& rm /tmp/blood.tar.gz
ENV PATH="/opt/blood/current:${PATH}" BLOOD_BIN=/opt/blood/current/blood BLOOD_CC=clang

# Warm the compiler cache so the first playground run is fast
RUN mkdir /opt/warm && cd /opt/warm \
	&& printf 'Package {\n    name: "play"\n    version: "0.1.0"\n    entry: "play.main"\n    caps: [.Stdio, .Clock, .Random]\n}\n' > package.blood \
	&& printf 'namespace play\n\npub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {\n    std.sys.Stdio.write_out("warm\\n")?\n}\n' > main.blood \
	&& blood run \
	&& rm -r /opt/warm

WORKDIR /app
ENV NODE_ENV=production BLOODBANK_DATA=/data PORT=3000
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/og-fonts ./og-fonts
EXPOSE 3000
CMD ["node", "build"]
