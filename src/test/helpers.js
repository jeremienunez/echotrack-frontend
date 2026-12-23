import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import App from '../App';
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

export const renderApp = (path = '/') => {
  window.history.pushState({}, '', path);
  return render(
    <Provider store={store}>
      <App />
    </Provider>
  );
};
