# Dormice sandbox base image: Ubuntu 24.04 + Python 3.12 + Node.js 24 LTS.
#
# Three rules this file lives by:
#   1. Layers are ordered by change frequency: system packages at the bottom,
#      the user account at the top, so routine tweaks rebuild little.
#   2. Everything installs into image paths (/opt, /usr/local), never into
#      /home/user — the per-sandbox disk is mounted over that directory at
#      runtime and would shadow anything baked underneath.
#   3. The sandbox runs as a non-root user (uid 1000, named "user") with
#      passwordless sudo — root inside the sandbox belongs to whoever runs
#      code in it; the security boundary is gVisor, not the uid.
#
# Build: docker build -t dormice-base:<date> images/
# Every *_MIRROR / *_DIST / *_INDEX / *_REGISTRY arg is optional and defaults
# to the official source; override them when building behind a slow network.

FROM ubuntu:24.04

# ---- Layer 1: system packages + Python (changes least) ----
# Removing EXTERNALLY-MANAGED: Ubuntu 24.04 blocks bare `pip install`
# (PEP 668); inside a disposable sandbox it must just work.
ARG UBUNTU_MIRROR=
RUN if [ -n "$UBUNTU_MIRROR" ]; then \
      sed -i "s|http://archive.ubuntu.com/ubuntu/|$UBUNTU_MIRROR|g; s|http://security.ubuntu.com/ubuntu/|$UBUNTU_MIRROR|g" \
        /etc/apt/sources.list.d/ubuntu.sources; \
    fi \
 && apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      python3 python3-pip python3-venv python3-dev \
      build-essential ca-certificates curl wget git unzip xz-utils \
      vim-tiny less jq ripgrep inotify-tools sudo \
 && rm -rf /var/lib/apt/lists/* \
 && rm -f /usr/lib/python3.12/EXTERNALLY-MANAGED \
 && ln -sf /usr/bin/python3 /usr/local/bin/python

# ---- Layer 2: Node.js LTS into /opt, sha256-pinned ----
# The checksums come from the official SHASUMS256.txt, so a poisoned mirror
# cannot slip a different tarball through no matter what NODE_DIST points at.
# TARGETARCH is set by BuildKit (amd64 / arm64); the tarball is unpacked to
# the arch-neutral /opt/node so later layers need not know the arch.
ARG TARGETARCH
ARG NODE_VERSION=v24.18.0
ARG NODE_SHA256_X64=55aa7153f9d88f28d765fcdad5ae6945b5c0f98a36881703817e4c450fa76742
ARG NODE_SHA256_ARM64=58c9520501f6ae2b52d5b210444e24b9d0c029a58c5011b797bc1fe7105886f6
ARG NODE_DIST=https://nodejs.org/dist
RUN arch="${TARGETARCH:-$(dpkg --print-architecture)}" \
 && case "$arch" in \
      amd64) node_arch=x64;   node_sha="$NODE_SHA256_X64" ;; \
      arm64) node_arch=arm64; node_sha="$NODE_SHA256_ARM64" ;; \
      *) echo "unsupported architecture: $arch" >&2; exit 1 ;; \
    esac \
 && curl -fsSL -o /tmp/node.tar.xz "$NODE_DIST/$NODE_VERSION/node-$NODE_VERSION-linux-$node_arch.tar.xz" \
 && echo "$node_sha  /tmp/node.tar.xz" | sha256sum -c - \
 && tar -xJf /tmp/node.tar.xz -C /opt \
 && mv "/opt/node-$NODE_VERSION-linux-$node_arch" /opt/node \
 && rm /tmp/node.tar.xz \
 && for b in node npm npx corepack; do \
      ln -s "/opt/node/bin/$b" "/usr/local/bin/$b"; \
    done

# ---- Layer 3: package-manager sources (tweaked more often) ----
# These affect what `pip install` / `npm install` reach at runtime, inside
# the sandbox — set them to regional mirrors when the host network needs it.
ARG PIP_INDEX=
ARG NPM_REGISTRY=
RUN if [ -n "$PIP_INDEX" ]; then \
      printf '[global]\nindex-url = %s\n' "$PIP_INDEX" > /etc/pip.conf; \
    fi \
 && if [ -n "$NPM_REGISTRY" ]; then \
      mkdir -p /opt/node/etc \
      && printf 'registry=%s\n' "$NPM_REGISTRY" > /opt/node/etc/npmrc; \
    fi

# ---- Layer 4: non-root user (top layer) ----
# ubuntu:24.04 ships an "ubuntu" user at uid 1000; replace it with "user" so
# the uid the executor chowns sandbox disks to always maps to the same name.
# The sudoers line is E2B's base template verbatim (their finalize step
# appends the same entry): agents installing packages is a core scenario,
# and container root buys nothing the gVisor boundary doesn't already deny.
# sudo is setuid elevation, so it only works when the host side opens both
# gates: runsc registered with --allow-suid (install.sh) and the executor
# omitting no-new-privileges (docker.ts launchContainer).
RUN userdel -r ubuntu 2>/dev/null; useradd -m -u 1000 -s /bin/bash -G sudo user \
 && echo 'user ALL=(ALL:ALL) NOPASSWD: ALL' >> /etc/sudoers
ENV LANG=C.UTF-8
USER user
WORKDIR /home/user
CMD ["/bin/bash"]
