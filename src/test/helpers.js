import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import App from '../App';
import { loginUser } from '../slices/authSlice';
import { createSession } from '../services/session';
import store from '../store';

const encode = (value) => {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

// Jeton de la même forme que celui de l'API : { sub, email, role, exp }.
export const createToken = ({ role = 'USER', email = 'lea@exemple.test', sub = 'user-1', expiresIn = 3600 } = {}) => {
  const exp = Math.floor(Date.now() / 1000) + expiresIn;
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub, email, role, exp })}.signature`;
};

// Ouvre une session sans passer par le formulaire de connexion.
export const logInAs = (options) => {
  store.dispatch(loginUser.fulfilled(createSession(createToken(options)), 'test'));
};

export const renderApp = (path = '/') => {
  window.history.pushState({}, '', path);
  return render(
    <Provider store={store}>
      <App />
    </Provider>
  );
};
