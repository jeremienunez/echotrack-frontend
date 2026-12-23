// src/services/session.js
// Session de l'utilisateur, gardée dans le navigateur : { token, data: { id, email, role } }.

const STORAGE_KEY = 'user';

export const decodeToken = (token) => {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
};

const isExpired = (payload) => typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();

// Construit la session à partir du jeton de l'API. Renvoie null s'il est illisible, sans rôle ou expiré.
export const createSession = (token) => {
  const payload = decodeToken(token);
  if (!payload?.role || isExpired(payload)) return null;

  return {
    token,
    data: { id: payload.sub, email: payload.email, role: payload.role },
  };
};

export const saveSession = (session) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
};

export const clearSession = () => {
  localStorage.removeItem(STORAGE_KEY);
};

export const loadSession = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;

  let session = null;
  try {
    session = createSession(JSON.parse(stored)?.token);
  } catch {
    // Contenu illisible : traité comme une absence de session.
  }

  if (!session) clearSession();
  return session;
};
