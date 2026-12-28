FROM node:22-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates xz-utils git clang lld && rm -rf /var/lib/apt/lists/*

# Blood toolchain for the playground
RUN curl -fsSL https://blood-lang.org/install.sh | sh
ENV PATH="/root/.blood/bin:${PATH}" BLOOD_BIN=/root/.blood/bin/blood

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
EXPOSE 3000
CMD ["node", "build"]
