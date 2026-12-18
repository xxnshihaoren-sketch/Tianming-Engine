// Bundle only this demo's known static modules. No remote imports or eval.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
const files=['src/rules.js','src/engine.js','examples/ferry.js','web/ui.js'];
const body=files.map(file=>readFileSync(file,'utf8')
  .replace(/^(import |export \{).*;$/gm,'')
  .replace(/^export (function |const )/gm,'$1')).join('\n');
if (/^\s*(import|export)\s/m.test(body) || /<\/script/i.test(body)) throw Error('Unexpected module syntax');
const html=readFileSync('web/index.html','utf8');
const original='<script type="module" src="./ui.js"></script>';
if (!html.includes(original)) throw Error('Demo entry point missing');
mkdirSync('build',{recursive:true});
writeFileSync('build/index.html',html.replace(original,()=>'<script>\n"use strict";\n'+body+'\n</script>'));
