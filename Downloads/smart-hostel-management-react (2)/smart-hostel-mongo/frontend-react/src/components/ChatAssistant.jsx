import { useState, useRef, useEffect } from 'react';
import client from '../api/client';

export default function ChatAssistant() {
  const [messages, setMessages] = useState([
    { role: 'bot', text: "Hi! I'm your Hostel AI Assistant. Ask me about gate timing, visitor policy, laundry rules, mess timings, or anything else in the hostel handbook." },
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, thinking]);

  async function ask() {
    const question = input.trim();
    if (!question) return;
    setMessages((m) => [...m, { role: 'user', text: question }]);
    setInput('');
    setThinking(true);
    try {
      const data = await client.post('/assistant/ask', { question });
      setMessages((m) => [...m, { role: 'bot', text: data.answer, source: data.source }]);
    } catch (e) {
      setMessages((m) => [...m, { role: 'bot', text: `Sorry, something went wrong: ${e.message}` }]);
    } finally {
      setThinking(false);
    }
  }

  return (
    <div className="card">
      <h3>🤖 Hostel AI Assistant</h3>
      <p className="card-subtitle">Ask anything about hostel rules — curfew, visitors, laundry, mess timing, complaints, emergencies.</p>
      <div className="chat-box">
        <div className="chat-messages" ref={scrollRef}>
          {messages.map((m, i) => (
            <div key={i} className={`chat-msg ${m.role}`}>
              {m.text}
              {m.role === 'bot' && m.source && (
                <div className="ai-tag" style={{ marginTop: 6 }}>
                  {m.source === 'llm' ? '🧠 LLM + retrieved rules' : '⚙️ keyword match'}
                </div>
              )}
            </div>
          ))}
          {thinking && <div className="chat-msg bot">🤖 Thinking...</div>}
        </div>
        <div className="chat-input-row">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. Can I bring a visitor after 8pm?"
            onKeyDown={(e) => e.key === 'Enter' && ask()}
          />
          <button className="btn accent" onClick={ask} disabled={thinking}>Ask</button>
        </div>
      </div>
    </div>
  );
}
