import typescript from 'rollup-plugin-typescript2';
import commonjs from '@rollup/plugin-commonjs';
import nodeResolve from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import serve from 'rollup-plugin-serve';
import json from '@rollup/plugin-json';

const dev = process.env.ROLLUP_WATCH;

export default {
  input: 'src/sidebar-card.ts',
  output: {
    file: 'dist/sidebar-card.js',
    format: 'es',
    sourcemap: false, // Disable source maps completely
    sourcemapExcludeSources: true, // Do not include sources in source maps
    inlineDynamicImports: true,
  },
  plugins: [
    nodeResolve({
      browser: true, // Use browser module versions
      preferBuiltins: false,
    }),
    commonjs(),
    typescript({
      typescript: require('typescript'),
      objectHashIgnoreUnknownHack: true,
      cacheRoot: '.rpt2_cache',
      tsconfigOverride: {
        compilerOptions: {
          sourceMap: false, // Disable TypeScript source maps
          inlineSourceMap: false,
          inlineSources: false,
          declaration: false,
          declarationMap: false,
        },
      },
    }),
    json(),
    dev &&
      serve({
        contentBase: 'dist',
        host: '0.0.0.0',
        port: 5000,
        headers: {
          'Access-Control-Allow-Origin': '*',
        },
      }),
    !dev && terser({
      compress: {
        drop_console: false, // Keep console.log output when needed
      },
      output: {
        comments: false, // Remove all comments, including source map references
      },
    }),
  ].filter(Boolean),
  
  // Silence harmless warnings
  onwarn(warning, warn) {
    // Ignore "this is undefined" warnings from external libraries
    if (warning.code === 'THIS_IS_UNDEFINED') return;
    // Ignore circular dependency warnings in node_modules
    if (warning.code === 'CIRCULAR_DEPENDENCY' && warning.importer?.includes('node_modules')) return;
    // Show other warnings
    warn(warning);
  },
};

