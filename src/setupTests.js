// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// jsdom n'implémente pas ces API du navigateur, utilisées par les décors et framer-motion.
class ObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

window.ResizeObserver = ObserverStub;
window.IntersectionObserver = ObserverStub;
window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};
// Sans contexte de dessin, les décors ne s'affichent pas : les tests portent sur la page.
HTMLCanvasElement.prototype.getContext = () => null;

// Aucun test ne doit joindre un vrai serveur : tout appel réseau non simulé échoue tout de suite.
const refuseNetwork = (target) => {
  throw new Error(`Appel réseau interdit pendant les tests : ${target}`);
};

window.fetch = refuseNetwork;
window.XMLHttpRequest = class {
  open(method, url) {
    refuseNetwork(`${method} ${url}`);
  }
};

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, '', '/');
});
