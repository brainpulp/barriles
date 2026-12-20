// Junta todo en un solo HTML que anda sin internet. Usa three y esbuild ya instalados en ../3d-calendar
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const base = path.resolve('../3d-calendar/node_modules'), { build } = createRequire(base + '/x.js')('esbuild');
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2021', nodePaths: [base], legalComments: 'inline' });
fs.writeFileSync('index.html', fs.readFileSync('src/page.html', 'utf8').replace('/*BUNDLE*/', () => r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')));
console.log('index.html', fs.statSync('index.html').size);
