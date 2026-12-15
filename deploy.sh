#!/usr/bin/env bash
# ============================================================================
# StitchPerfect frontend — deploy from this Mac to the Hostinger VPS
#
# One script for the whole monorepo. Builds an app in apps/<app>, uploads the
# build to the deploy user's staging directory, and asks the privileged
# server-side release manager to publish it as a new release (atomic symlink
# flip, with rollback available).
#
# This script NEVER touches the server directly. Everything privileged happens
# inside /usr/local/sbin/stitchperfect-update.sh, which the deploy user may run
# only for an exact, enumerated set of arguments (NOPASSWD sudo). Nothing here
# can restart a service, edit Nginx, or reach the database.
#
# Prerequisites on this machine:
#   - Node/npm
#   - SSH access to the VPS as the deploy user (see SSH_TARGET below)
#
# Usage:
#   ./deploy.sh admin                 Build and deploy the admin app
#   ./deploy.sh measurements          Build and deploy the measurements app
#   ./deploy.sh all                   Both, admin first
#   ./deploy.sh build-only <app>      Build and pack locally; upload nothing
#   ./deploy.sh rollback <app>        Point <app> back at its previous release
#   ./deploy.sh status                Show what each app currently serves
#
#   -y / --yes    Skip the confirmation prompt (for CI or repeat runs)
#
# Examples:
#   ./deploy.sh admin
#   SSH_TARGET=my-vps ./deploy.sh all
#   ./deploy.sh rollback measurements
# ============================================================================
set -Eeuo pipefail

# --- CONFIG (override via env) ----------------------------------------------
# The VPS hosts several applications; this alias is the host, not the app.
SSH_TARGET="${SSH_TARGET:-my-hostinger}"
REMOTE_STAGING="${REMOTE_STAGING:-/home/deploy/deployments/stitchperfect}"
REMOTE_UPDATE="${REMOTE_UPDATE:-/usr/local/sbin/stitchperfect-update.sh}"
# Minimum free space (MiB) required on the remote filesystem before uploading.
MIN_FREE_MIB="${DEPLOY_MIN_FREE_MIB:-1024}"

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APPS=(admin measurements)
ASSUME_YES=0
TARBALL=""

log() { echo "[$(date +%FT%T)] $*"; }
die() { echo "[$(date +%FT%T)] ERROR: $*" >&2; exit 1; }

# Always clean up the temporary tarball, including on failure.
cleanup() { [[ -n "$TARBALL" && -f "$TARBALL" ]] && rm -f "$TARBALL"; }
trap cleanup EXIT

valid_app() {
    local a="${1:-}"
    for x in "${APPS[@]}"; do [[ "$a" == "$x" ]] && return 0; done
    die "unknown app '${a:-<none>}' (expected: ${APPS[*]})"
}

confirm() {
    (( ASSUME_YES )) && return 0
    local what="$1"
    printf 'About to %s on %s. Continue? [y/N] ' "$what" "$SSH_TARGET"
    local reply; read -r reply
    [[ "$reply" == [yY] || "$reply" == [yY][eE][sS] ]] || die "aborted by user — nothing was changed."
}

ssh_run()  { ssh -o BatchMode=yes "$SSH_TARGET" "$@"; }
ssh_sudo() { ssh -o BatchMode=yes "$SSH_TARGET" "sudo -n ${REMOTE_UPDATE} $*"; }

# Fail before uploading rather than filling the server's disk.
require_remote_space() {
    local dir="$1" avail_kib avail_mib
    avail_kib="$(ssh_run "d='${dir}'; while [ ! -d \"\$d\" ] && [ \"\$d\" != / ]; do d=\$(dirname \"\$d\"); done; df -Pk \"\$d\" | awk 'NR==2{print \$4}'")" \
        || die "could not determine remote free space for ${dir}"
    [[ "$avail_kib" =~ ^[0-9]+$ ]] || die "unexpected df output for ${dir}: '${avail_kib}'"
    avail_mib=$(( avail_kib / 1024 ))
    log "Remote free space: ${avail_mib} MiB (required: ${MIN_FREE_MIB} MiB)"
    (( avail_mib >= MIN_FREE_MIB )) \
        || die "insufficient remote space: ${avail_mib} MiB < ${MIN_FREE_MIB} MiB — aborting before any change."
}

# --- Build ------------------------------------------------------------------
build_app() {
    local app="$1" src="${REPO_ROOT}/apps/$1"
    [[ -d "$src" ]] || die "app source not found: ${src}"

    # Each app installs in isolation; the root package has no workspaces.
    if [[ ! -d "${src}/node_modules" ]]; then
        log "Installing ${app} dependencies (npm ci)"
        npm --prefix "$src" ci
    fi

    log "Building ${app} (npm run build)"
    npm --prefix "$src" run build

    [[ -f "${src}/dist/index.html" ]] || die "${app} build produced no dist/index.html"

    TARBALL="$(mktemp -t "stitchperfect-${app}")".tgz
    # COPYFILE_DISABLE/--no-mac-metadata keep macOS AppleDouble "._*" files out
    # of the archive; they would otherwise be published as part of the release.
    log "Packing ${app} build"
    if tar --no-mac-metadata --version >/dev/null 2>&1; then
        COPYFILE_DISABLE=1 tar --no-mac-metadata -czf "$TARBALL" -C "${src}/dist" .
    else
        COPYFILE_DISABLE=1 tar -czf "$TARBALL" -C "${src}/dist" .
    fi
    # Process substitution, not a pipe: under `pipefail`, `grep -q` closing the
    # pipe early can make tar fail and abort an otherwise valid deploy.
    if grep -q '/\._' < <(tar -tzf "$TARBALL"); then
        die "archive contains macOS metadata files — refusing to publish"
    fi
    log "Packed ${app}: ${TARBALL} ($(du -h "$TARBALL" | cut -f1))"
}

# --- Deploy -----------------------------------------------------------------
deploy_app() {
    local app="$1"
    valid_app "$app"
    build_app "$app"
    confirm "publish ${app} as a new release"

    local remote_dir="${REMOTE_STAGING}/frontend/${app}"
    ssh_run "mkdir -p '${remote_dir}'"
    require_remote_space "$remote_dir"

    log "Uploading ${app} build to ${SSH_TARGET}:${remote_dir}/app-new.tar.gz"
    scp -q "$TARBALL" "${SSH_TARGET}:${remote_dir}/app-new.tar.gz"

    # Verify the upload byte-for-byte before anything privileged reads it.
    local local_sum remote_sum
    local_sum="$(shasum -a 256 "$TARBALL" | awk '{print $1}')"
    remote_sum="$(ssh_run "sha256sum '${remote_dir}/app-new.tar.gz' | awk '{print \$1}'")"
    [[ "$local_sum" == "$remote_sum" ]] \
        || die "upload checksum mismatch for ${app} — staged file is corrupt, NOT publishing. local=${local_sum} remote=${remote_sum}"
    log "Upload verified (sha256 ${local_sum})"

    log "Publishing ${app} release (atomic symlink flip)..."
    ssh_sudo frontend "$app"
    log "${app} deploy finished."

    rm -f "$TARBALL"; TARBALL=""
}

rollback_app() {
    local app="$1"
    valid_app "$app"
    confirm "roll ${app} back to its previous release"
    ssh_sudo rollback-frontend "$app"
}

status() {
    local app
    for app in "${APPS[@]}"; do
        printf '%-14s ' "$app"
        ssh_run "readlink -f /opt/stitchperfect/frontend/${app}/current 2>/dev/null || echo '(not published)'"
    done
}

usage() {
    awk 'NR==1{next} !/^#/{exit} {print}' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
}

main() {
    local args=()
    local a
    for a in "$@"; do
        case "$a" in
            -y|--yes) ASSUME_YES=1 ;;
            *) args+=("$a") ;;
        esac
    done
    set -- "${args[@]:-}"

    case "${1:-}" in
        admin|measurements) deploy_app "$1" ;;
        all)                deploy_app admin; deploy_app measurements ;;
        build-only)         valid_app "${2:-}"; build_app "$2"
                            log "artifact kept at: ${TARBALL}"; TARBALL="" ;;
        rollback)           rollback_app "${2:-}" ;;
        status)             status ;;
        ""|-h|--help|help)  usage ;;
        *)                  die "unknown command '$1' (see: $0 --help)" ;;
    esac
}

main "$@"
