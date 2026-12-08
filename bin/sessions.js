#!/usr/bin/env node
// The `sessions` command. Where the package has its TypeScript `source/` (the
// tree it is developed in) it runs that directly (Node 22.18+ strips types);
// an installed copy ships no `source/`, only the compiled `build/package/`, so
// it runs that instead. Node refuses to strip types under `node_modules`,
// which is why an installed package can't run the source.
import {existsSync} from 'node:fs';

const source = new URL('../source/cli/cli.ts', import.meta.url);

await import(
  existsSync(source) ? source.href : '../build/package/cli/cli.js'
);
