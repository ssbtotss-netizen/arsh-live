// يبني الخادم كملف واحد dist/main.js مع تضمين حزم المستودع (@batoot/*) وترك بقية الحزم خارجية
import { build } from 'esbuild';
await build({
  entryPoints: ['src/main.ts'],
  outfile: 'dist/main.js',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  plugins: [{
    name: 'externals',
    setup(b) {
      b.onResolve({ filter: /^[^./]/ }, (a) => (a.path.startsWith('@batoot/') ? undefined : { path: a.path, external: true }));
    },
  }],
});
console.log('built dist/main.js');
