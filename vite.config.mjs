import { defineConfig, loadEnv, transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

// Environment variables read by the code as process.env.REACT_APP_* (Create React App style).
// Each one is replaced at build time by its value, or by `undefined` when it is not set,
// as react-scripts did. Any other REACT_APP_* variable present at build time is replaced too.
const READ_BY_CODE = [
  'REACT_APP_API_BASE_URL',
  'REACT_APP_GEMINI_API_KEY',
  'REACT_APP_GOOGLE_API_KEY',
  'REACT_APP_GOOGLE_MAPS_API_KEY',
];

// Create React App accepted JSX in .js files. Vite only parses JSX in .jsx files,
// so the .js files of src/ are compiled as JSX before Vite's own transform.
function jsxInJsFiles() {
  let oxcOptions = {};
  return {
    name: 'echotrack:jsx-in-js',
    enforce: 'pre',
    configResolved(config) {
      // eslint-disable-next-line no-unused-vars
      const { include, exclude, jsxInject, jsxRefreshInclude, jsxRefreshExclude, ...rest } = config.oxc || {};
      oxcOptions = rest;
    },
    async transform(code, id) {
      if (!/\/src\/.*\.js$/.test(id.split('?')[0])) return null;
      const result = await transformWithOxc(code, id, { ...oxcOptions, lang: 'jsx' });
      return { code: result.code, map: result.map };
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'REACT_APP_');
  // PORT may come from the shell or from .env, as with react-scripts. 4000 is the origin the
  // API accepts (CORS); 3000 is the API's own port.
  const { PORT } = loadEnv(mode, process.cwd(), 'PORT');
  const define = {};
  // Vitest reads process.env directly (see test.env below): the values of a local .env stay out
  // of the tests, and an unset variable is not turned into the text "undefined".
  if (mode !== 'test') {
    for (const key of new Set([...READ_BY_CODE, ...Object.keys(env)])) {
      define[`process.env.${key}`] = env[key] === undefined ? 'undefined' : JSON.stringify(env[key]);
    }
  }

  return {
    plugins: [jsxInJsFiles(), react()],
    envPrefix: 'REACT_APP_',
    define,
    // Lets the dependency scanner of the dev server read JSX in .js files.
    optimizeDeps: { rolldownOptions: { moduleTypes: { '.js': 'jsx' } } },
    css: { postcss: { plugins: [tailwindcss(), autoprefixer()] } },
    server: { port: Number(PORT) || 4000 },
    build: {
      outDir: 'build',
      // Same folder name as Create React App, so hosting rules for /static/ still apply.
      assetsDir: 'static',
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/setupTests.js',
      env: { REACT_APP_API_BASE_URL: 'http://api.test' },
    },
  };
});
