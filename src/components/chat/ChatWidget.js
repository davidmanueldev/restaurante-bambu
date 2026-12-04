'use client';
import { useSession } from 'next-auth/react';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import ChatMessage from './ChatMessage';

const QUICK_ACTIONS = [
  { label: 'Recomendaciones', text: '¿Qué plato me recomiendas para hoy?' },
  { label: 'Reservar mesa', text: '¿Cómo puedo reservar una mesa?' },
  { label: 'Ver el menú', text: '¿Qué tienen en el menú?' },
  { label: 'Horarios', text: '¿Cuál es su horario de atención?' },
];

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [initialized, setInitialized] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const session = useSession();

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  useEffect(() => {
    if (isOpen && !initialized) {
      setInitialized(true);
      initializeChat();
    }
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [isOpen]);

  async function initializeChat() {
    setLoading(true);
    try {
      const res = await fetch('/api/recommendations');
      const data = await res.json();
      setRecommendations(data);

      const userName = session?.data?.user?.name?.split(' ')[0] || null;
      const greeting = userName ? `Hola, ${userName}.` : 'Hola.';
      const recsMessage = data.recommendations?.length > 0
        ? ` Sugerencias de hoy: **${data.recommendations.slice(0, 3).map(r => r.name).join('**, **')}**.`
        : '';

      const welcomeMsg = `${greeting} Soy el asistente de Restaurante Bambú. Puedo ayudarte con el menú, horarios, pedidos o reservaciones.${recsMessage}`;

      setMessages([{ role: 'assistant', content: welcomeMsg }]);
    } catch {
      setMessages([{
        role: 'assistant',
        content: 'Hola. Soy el asistente de Restaurante Bambú. ¿En qué puedo ayudarte hoy?',
      }]);
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage(text) {
    const trimmed = text?.trim();
    if (!trimmed || loading) return;

    setHasInteracted(true);
    const userMsg = { role: 'user', content: trimmed };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          conversationHistory: messages,
        }),
      });

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Hubo un problema de conexión. Por favor, intenta de nuevo.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed bottom-20 right-4 sm:right-6 w-[calc(100vw-2rem)] sm:w-96 h-[32rem] bg-white rounded-2xl shadow-lg border border-stone-200 flex flex-col z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 bg-stone-900 text-white shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-primary-400 shrink-0" />
              <div>
                <h3 className="text-sm font-medium leading-tight">Asistente Bambú</h3>
                <span className="text-stone-400 text-xs">Menú, horarios y reservas</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 !p-0 flex items-center justify-center rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
              aria-label="Cerrar chat"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1 bg-[#faf9f6]">
            {messages.map((msg, i) => (
              <ChatMessage key={i} role={msg.role} content={msg.content} />
            ))}

            {!hasInteracted && !loading && recommendations?.recommendations?.length > 0 && messages.length > 0 && (
              <div className="mt-3 mb-1">
                <p className="text-xs font-medium text-stone-500 mb-2 px-0.5">
                  Sugerencias del menú
                </p>
                <div className="flex gap-2 overflow-x-auto pb-2 snap-x snap-mandatory">
                  {recommendations.recommendations.slice(0, 4).map((item) => (
                    <a
                      key={item._id}
                      href="/menu"
                      className="flex-shrink-0 snap-start w-28 bg-white border border-stone-200 rounded-xl p-2 hover:border-stone-300 transition-colors"
                    >
                      <div className="w-full h-14 bg-stone-50 rounded-lg overflow-hidden mb-1.5 flex items-center justify-center">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            width={56}
                            height={56}
                            className="object-contain w-full h-full"
                          />
                        ) : (
                          <span className="text-xs text-stone-400">Sin foto</span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-stone-800 leading-snug line-clamp-2 mb-0.5">{item.name}</p>
                      {item.basePrice > 0 && (
                        <p className="text-xs text-stone-500 font-mono tabular-nums">Bs {item.basePrice}</p>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-2 py-2 text-xs text-stone-500">
                <span className="w-1.5 h-1.5 rounded-full bg-stone-400" />
                <span>Escribiendo...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Actions */}
          {!hasInteracted && !loading && messages.length > 0 && (
            <div className="px-4 py-2 bg-white border-t border-stone-100 flex flex-wrap gap-1.5 shrink-0">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  onClick={() => sendMessage(action.text)}
                  className="text-xs bg-stone-100 hover:bg-stone-200 text-stone-700 font-medium px-2.5 py-1.5 rounded-md border border-stone-200/80 transition-colors whitespace-nowrap"
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="p-3 bg-white border-t border-stone-200 shrink-0">
            <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 focus-within:border-primary-600 focus-within:bg-white transition-colors">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Escribe una consulta"
                disabled={loading}
                className="flex-1 !mb-0 !p-1 !border-0 !bg-transparent !ring-0 text-sm text-stone-800 placeholder:text-stone-400 outline-none disabled:opacity-50"
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading}
                className="w-8 h-8 !p-0 bg-primary-600 hover:bg-primary-700 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-lg flex items-center justify-center transition-colors shrink-0"
                aria-label="Enviar"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Button */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        className={`fixed bottom-5 right-4 sm:right-6 w-12 h-12 !p-0 rounded-full shadow-md z-50 flex items-center justify-center transition-colors duration-150 ${
          isOpen
            ? 'bg-stone-800 hover:bg-stone-900 text-white'
            : 'bg-primary-600 hover:bg-primary-700 text-white'
        }`}
        aria-label={isOpen ? 'Cerrar asistente' : 'Abrir asistente Bambú'}
      >
        {isOpen ? (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
          </svg>
        )}
      </button>
    </>
  );
}
