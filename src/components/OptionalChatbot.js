import React from 'react';
import Chatbot from './Chatbot';

// Sans clé Gemini, l'assistant ne peut répondre à rien : son bouton n'est pas affiché.
const OptionalChatbot = () => (process.env.REACT_APP_GEMINI_API_KEY ? <Chatbot /> : null);

export default OptionalChatbot;
