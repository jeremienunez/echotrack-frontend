// src/utils/userDisplay.js

export const getDisplayName = (user) =>
  [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.username || user?.email || '';

export const getInitials = (user) => {
  const words = getDisplayName(user).split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? '').slice(0, 2);
  return letters.toUpperCase();
};
