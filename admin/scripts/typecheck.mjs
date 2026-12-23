import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
let ts;
try {
  ts = require('typescript');
} catch {
  ts = require('../../mobile/node_modules/typescript/lib/typescript.js');
}

const projectDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const configPath = resolve(projectDir, 'tsconfig.json');
const config = ts.readConfigFile(configPath, ts.sys.readFile);
if (config.error) {
  process.stderr.write(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  process.exit(1);
}
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, projectDir, undefined, configPath);
const options = { ...parsed.options };
if (!existsSync(resolve(projectDir, 'node_modules', '@types', 'react'))) {
  options.baseUrl = projectDir;
  options.paths = {
    react: ['../mobile/node_modules/@types/react/index.d.ts'],
    'react/jsx-runtime': ['../mobile/node_modules/@types/react/jsx-runtime.d.ts'],
    'react-dom/client': ['./src/react-dom-client.d.ts'],
  };
}
const program = ts.createProgram(parsed.fileNames, options);
const diagnostics = [...parsed.errors, ...ts.getPreEmitDiagnostics(program)];
if (diagnostics.length) {
  process.stderr.write(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCurrentDirectory: ts.sys.getCurrentDirectory,
    getCanonicalFileName: (fileName) => fileName,
    getNewLine: () => ts.sys.newLine,
  }));
  process.exitCode = 1;
} else {
  process.stdout.write(`Typecheck passed for ${parsed.fileNames.length} TypeScript source files.\n`);
}
