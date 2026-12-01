# 0004 cross-spawn 7.1.1 before it is a week old

Status: accepted, until 2026-12-06

## Context
`minimumReleaseAge` in `pnpm-workspace.yaml` keeps out any version published less than a week ago. ESLint depends on
`cross-spawn` `^7.0.6`, and the lock held 7.0.6. Three advisories cover that version, all about how arguments reach
`cmd.exe` on Windows:

- GHSA-ghv9-86vm-4v8m (CVE-2026-137199, critical): arguments to a batch file could break out of their quotes and run
  commands. It covers every 7.x before 7.1.0 and is in the advisory database the audit reads.
- GHSA-m6qr-m48x-3xhh (medium): two or more backslashes before a double quote, or at the end of an argument, could
  split it or swallow the next ones. It covers 7.0.4 to 7.0.6 and is fixed in 7.1.0.
- GHSA-w3gc-668g-rf8f (high): 7.1.0 escapes batch files the new way only when it recognises them, and a command name
  with quotes or a space could slip past. It covers every 7.x before 7.1.1.

The maintainers published the last two in the package's repository; the database does not list them yet. 7.1.1, the
first release none of the three covers, came out on 2026-11-28, so pnpm refuses it until 2026-12-06.

Besides the fixes in 7.1.0 (batch-file arguments quoted rather than escaped with `^`, `%` kept from expanding a
variable, `cmd.exe` run with `/e:on /v:off`, a line break in an argument refused), 7.1.1 always quotes the command
name for `cmd.exe` and strips double quotes from it, treats any trailing whitespace like a trailing space, and finds
the command through the child's own PATHEXT. All of it is on the Windows path; elsewhere the package runs as before.
Its dependencies are the same, and pnpm runs none of its scripts on install.

## Decision
`cross-spawn@7.1.1` is listed under `minimumReleaseAgeExclude`, by exact version, and the lock takes it. ESLint's
range already admits it, so no override is needed.

## Alternatives
Waiting a week would leave the lock failing the advisory scan. Excluding the package name would let any later
`cross-spawn` release skip the wait too. 7.1.0 is four hours older but still open to GHSA-w3gc-668g-rf8f, which would
turn the scan red again once the database lists it. 7.1.2 fixes no advisory, only a Windows regression in how a batch
file found on the `PATH` locates its own folder.

## Consequences
The entry stops mattering on 2026-12-06, when 7.1.1 is a week old. The first dependency update after that date removes
the entry and its comment line.
