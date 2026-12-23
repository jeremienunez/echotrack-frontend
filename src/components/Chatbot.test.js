import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Chatbot from './Chatbot';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const ask = async (question) => {
  render(<Chatbot />);
  await userEvent.click(screen.getByRole('button', { name: 'Ouvrir le chatbot' }));
  await userEvent.type(screen.getByLabelText('Saisir votre message'), question);
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer le message' }));
};

test('met en forme la réponse sans exécuter le HTML qu\'elle contient', async () => {
  vi.stubEnv('REACT_APP_GEMINI_API_KEY', 'cle-de-test');
  vi.stubGlobal('fetch', async () => ({
    ok: true,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: '**Astuce** <img src=x onerror=alert(1)>' }] } }],
    }),
  }));

  await ask('Bonjour');

  expect(await screen.findByText('Astuce')).toHaveClass('font-bold');
  expect(screen.getByText(/<img src=x onerror=alert\(1\)>/)).toBeInTheDocument();
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});

test('sans clé, prévient et n\'appelle rien', async () => {
  vi.stubEnv('REACT_APP_GEMINI_API_KEY', '');

  await ask('Bonjour');

  expect(screen.getByText(/clé API Gemini n'est pas configurée/i)).toBeInTheDocument();
});
