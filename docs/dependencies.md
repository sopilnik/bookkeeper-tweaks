# Dependencies

The extension ships no package: every dependency is a build, lint or test tool, and the bundle holds only the code in
`src/`. Versions are exact in `package.json` and resolved in `pnpm-lock.yaml`. Each line carries the date of its last
check.

## Development

| Name | Version | Purpose | Checked |
| --- | --- | --- | --- |
| @eslint/js | 10.0.1 | ESLint's recommended rules | 2026-11-30 |
| @playwright/test | 1.64.1 | End-to-end tests of the built extension in Chromium | 2026-11-30 |
| @stylistic/eslint-plugin | 5.10.0 | The house style and the blank-line rules inside ESLint | 2026-11-30 |
| @types/chrome | 0.3.6 | Types of the extension APIs | 2026-11-30 |
| @types/node | 26.6.5 | Node types for the build scripts and the tests | 2026-11-30 |
| esbuild | 0.28.2 | Bundles each entry into a classic script. Security cost: its install script runs (`allowBuilds`); it checks and links the platform binary the lock installs, and fetches one from the npm registry, hash-checked, only if that is missing | 2026-12-01 |
| eslint | 10.15.0 | Linter | 2026-11-30 |
| happy-dom | 21.0.4 | DOM for the unit tests that need one | 2026-11-30 |
| typescript | 6.0.3 | Type checker | 2026-11-30 |
| typescript-eslint | 8.73.0 | TypeScript parser and rules for ESLint | 2026-11-30 |
| vitest | 5.0.5 | Unit test runner | 2026-11-30 |
