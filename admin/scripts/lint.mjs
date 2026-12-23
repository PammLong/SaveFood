import { createRequire } from 'node:module';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let ts;
try {
  ts = require('typescript');
} catch {
  ts = require('../../mobile/node_modules/typescript/lib/typescript.js');
}

const sourceDir = new URL('../src/', import.meta.url);
const files = await readdir(sourceDir);
const sourceFiles = files.filter((file) => /\.(ts|tsx)$/.test(file));
const failures = [];

for (const file of sourceFiles) {
  const source = await readFile(new URL(file, sourceDir), 'utf8');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (node) => {
    if (ts.isDebuggerStatement(node)) failures.push(`${file}: debugger statement`);
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)
      && node.expression.expression.getText(ast) === 'console' && node.expression.name.text === 'log') {
      failures.push(`${file}: remove console.log before shipping`);
    }
    if (node.kind === ts.SyntaxKind.AnyKeyword) failures.push(`${file}: explicit any type`);
    ts.forEachChild(node, visit);
  };
  visit(ast);
}

if (failures.length) {
  process.stderr.write(`${failures.join('\n')}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`Lint checks passed for ${sourceFiles.length} TypeScript source files.\n`);
}
