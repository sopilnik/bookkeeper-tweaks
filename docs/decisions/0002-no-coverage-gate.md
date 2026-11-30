# 0002 No coverage gate yet

Status: accepted

## Context
The template's gate ends its test step with `pnpm run test:coverage`, with lcov and junit reporters. The extension has
no such script and no coverage provider: `vitest.config.ts` sets none and no `@vitest/coverage-*` package is installed.
`pnpm test` runs Vitest over `tests/unit/**/*.test.ts`, in Node, or in happy-dom where a test file asks for it. The
Playwright tests (`pnpm test:e2e`) load the built extension into Chromium; they run in CI, not in the gate.

## Decision
The gate runs `pnpm test` without coverage. A coverage floor needs a measured starting point, so it comes as a task of
its own: a provider, a `test:coverage` script with lcov and junit reporters, and the gate line put back.

## Alternatives
Adding a provider together with these records would add a development dependency, and a number with no floor to hold
it, in a change meant to leave behaviour as it is.

## Consequences
No number guards against a drop in coverage; new code is covered only by the tests written with it.
