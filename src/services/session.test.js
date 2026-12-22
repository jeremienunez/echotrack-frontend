import { createToken } from '../test/helpers';
import { createSession, loadSession, saveSession } from './session';

test('lit l\'utilisateur dans le jeton de l\'API, accents compris', () => {
  const token = createToken({ sub: 'user-7', email: 'zoé@exemple.test', role: 'ADMIN' });

  expect(createSession(token)).toEqual({
    token,
    data: { id: 'user-7', email: 'zoé@exemple.test', role: 'ADMIN' },
  });
});

test('retrouve la session enregistrée', () => {
  const session = createSession(createToken());
  saveSession(session);
  expect(loadSession()).toEqual(session);
});

test.each([
  ['un contenu illisible', '{pas du json'],
  ['un jeton absent', '{"data":{"role":"ADMIN"}}'],
  ['un jeton illisible', '{"token":"abc"}'],
  ['une valeur nulle', 'null'],
])('ignore et efface %s', (_, stored) => {
  localStorage.setItem('user', stored);
  expect(loadSession()).toBeNull();
  expect(localStorage.getItem('user')).toBeNull();
});

test('ignore une session expirée', () => {
  localStorage.setItem('user', JSON.stringify({ token: createToken({ expiresIn: -1 }) }));
  expect(loadSession()).toBeNull();
});

test('le rôle vient du jeton, pas de ce qui est écrit à côté', () => {
  localStorage.setItem('user', JSON.stringify({ token: createToken({ role: 'USER' }), data: { role: 'ADMIN' } }));
  expect(loadSession().data.role).toBe('USER');
});
