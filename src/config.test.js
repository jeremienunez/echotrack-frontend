const loadConfig = async (value) => {
  vi.resetModules();
  vi.stubEnv('REACT_APP_API_BASE_URL', value);
  return import('./config');
};

afterEach(() => vi.unstubAllEnvs());

test('utilise l\'API locale quand REACT_APP_API_BASE_URL est absente', async () => {
  const { API_BASE_URL } = await loadConfig('');
  expect(API_BASE_URL).toBe('http://localhost:3000');
});

test('utilise REACT_APP_API_BASE_URL, sans « / » final', async () => {
  const { API_BASE_URL } = await loadConfig('https://api.exemple.test/');
  expect(API_BASE_URL).toBe('https://api.exemple.test');
});
