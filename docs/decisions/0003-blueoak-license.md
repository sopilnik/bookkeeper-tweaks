# 0003 BlueOak-1.0.0 on the license allow-list

Status: accepted

## Context
`license-allowlist.txt` is the set of licenses a package in `pnpm-lock.yaml` may carry, one SPDX id per line:
permissive licenses without copyleft, plus MPL-2.0 for libraries used unmodified. Each addition to it is a decision.

minimatch is licensed BlueOak-1.0.0, and so is `@isaacs/nonrecursive-glob-match`, which minimatch 11 brings in. ESLint
and typescript-eslint depend on minimatch, and the versions that left the minimatch 10 advisory (GHSA-g3hv-75wg-m249)
require minimatch 11. The Blue Oak Model License 1.0.0 is permissive, has no copyleft and is OSI-approved (the SPDX
license list marks it so).

## Decision
BlueOak-1.0.0 is on the allow-list.

## Alternatives
Keeping it off would need a lint stack without minimatch, which ESLint and typescript-eslint both use: minimatch is
BlueOak-1.0.0 from 10.1 on, so the versions before the fix carried it too.

## Consequences
No check reads the list yet, so a new license can still enter the lock unnoticed. The planned check is osv-scanner over
the whole lock, in place of the audit step that scans it for advisories today:

```sh
allowed=$(paste -sd, license-allowlist.txt); osv-scanner scan source --licenses="$allowed" --lockfile pnpm-lock.yaml
```

Run by hand on this lock it passes; without BlueOak-1.0.0 it fails on the two packages above. Both are development
tools, and nothing under this license ships in the extension.
