#!/usr/bin/env bash
# Put our one commit on top of the Cherry Studio commit that is checked out,
# and prove that the result is the same tree as the commit we want to propose.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
git config user.name "Asgeir Albretsen"
git config user.email "27891362+Albretsen@users.noreply.github.com"
git am "$here/change.patch"
want="$(cat "$here/tree")"
got="$(git rev-parse 'HEAD^{tree}')"
echo "base $(git rev-parse HEAD^1)"
echo "tree $got"
[ "$want" = "$got" ] || { echo "::error::the patched tree differs from the prepared commit ($want)"; exit 1; }
git show --stat --format='%h %s' HEAD
