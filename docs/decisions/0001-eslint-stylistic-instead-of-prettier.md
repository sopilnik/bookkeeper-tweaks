# 0001 Style checked by ESLint, no Prettier

Status: accepted

## Context
The language template's gate includes `pnpm exec prettier --check .`. The extension has never used Prettier, and it is
not among its development dependencies. The gate runs `pnpm exec eslint --max-warnings 0 .` (everything but `dist/`);
CI runs `pnpm lint` over `scripts src tests *.js *.ts`. The config holds the house style through
`@stylistic/eslint-plugin` (single quotes, no semicolons, blank lines between statements, no padding inside blocks, no
repeated empty lines) and core rules for code shape (function length, nesting depth, complexity, parameter count,
braces on every body). `.editorconfig` sets the indent, line endings and the final newline for editors.

## Decision
The Prettier command is not part of this repository's gate. ESLint is the style check.

## Alternatives
Adding Prettier would reformat the tree in a mechanical task of its own and would overlap with the blank-line rules
ESLint already holds, leaving two tools to keep in agreement.

## Consequences
Indentation and line width are not checked by any tool; `.editorconfig` only guides editors. JSON, CSS, HTML, Markdown
and workflow files are not style-checked. A formatter, or the matching stylistic rules, comes as a task of its own and
then the gate takes its check back.
