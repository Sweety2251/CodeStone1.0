import { useState, useRef, useEffect, useCallback } from "react";
import "./index.css";

// ─── AI Database ──────────────────────────────
const aiDatabase = [
  { id: 1, topic: "Artificial Intelligence", keywords: ["AI", "artificial intelligence"], definition: "AI is the simulation of human intelligence in machines programmed to think and learn like humans.", explanation: "AI enables computers to perform tasks requiring human intelligence, such as visual perception, speech recognition, decision-making, and language translation." },
  { id: 2, topic: "Neural Networks", keywords: ["neural network", "neural net", "deep learning"], definition: "Neural networks are computing systems inspired by biological neural networks that constitute animal brains.", explanation: "They consist of interconnected nodes (neurons) organized in layers that process data through weighted connections, enabling pattern recognition and learning from examples." },
];

const DEMO_VIDEO = "./src/assets/Ai learning video.mp4";

// ─── FIXED HOOKS ──────────────────────
function useSpeechToText({ onResult, onError }) {
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { 
      setSupported(false); 
      return; 
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onresult = (event) => {
      let interim = "", final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += t;
        else interim += t;
      }
      onResult({ interim, final });
    };
    recognition.onerror = (event) => { 
      setListening(false); 
      onError?.(event.error); 
    };

    recognitionRef.current = recognition;
  }, [onResult, onError]);

  const start = useCallback(() => {
    if (recognitionRef.current && !listening) try { 
      recognitionRef.current.start(); 
    } catch {}
  }, [listening]);

  const stop = useCallback(() => {
    if (recognitionRef.current && listening) recognitionRef.current.stop();
  }, [listening]);

  return { listening, supported, start, stop };
}

function useTextToSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [supported] = useState('speechSynthesis' in window);

  const speak = useCallback((text, options = {}) => {
    if (!supported || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang || 'en-US';
    utterance.rate = options.rate || 1;
    utterance.pitch = options.pitch || 1;
    utterance.volume = options.volume || 1;

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, [supported]);

  return { speaking, supported, speak };
}

// ─── SHARED COMPONENTS ──────────────────────
function AnswerCard({ topic, onClose, autoSpeakExplanation = false }) {
  const [view, setView] = useState(autoSpeakExplanation ? "explanation" : "definition");
  const { speak, speaking } = useTextToSpeech();

  useEffect(() => {
    if (autoSpeakExplanation && topic && view === "explanation") {
      speak(topic.explanation, { rate: 0.9 });
    }
  }, [topic, autoSpeakExplanation, view, speak]);

  if (!topic) return null;

  const handleReadAloud = () => {
    const content = view === "definition" ? topic.definition : topic.explanation;
    speak(content, { rate: 0.9 });
  };

  return (
    <div style={{
      margin: "16px 0", borderRadius: 14, overflow: "hidden",
      border: "1px solid rgba(99,102,241,0.3)",
      background: "linear-gradient(135deg, rgba(30,27,75,0.95), rgba(15,23,42,0.98))",
      boxShadow: "0 8px 32px rgba(99,102,241,0.2)",
    }}>
      <div style={{ 
        display: "flex", justifyContent: "space-between", alignItems: "center", 
        padding: "12px 16px", background: "rgba(99,102,241,0.15)" 
      }}>
        <span style={{ color: "#818cf8", fontWeight: 700, fontSize: 13 }}>
          🤖 AI KNOWLEDGE BASE
        </span>
        {onClose && (
          <button onClick={onClose} style={{ 
            background: "none", border: "none", color: "#64748b", 
            cursor: "pointer", fontSize: 18 
          }}>✕</button>
        )}
      </div>
      <div style={{ padding: "14px 16px" }}>
        <h3 style={{ margin: 0, color: "#e2e8f0", fontSize: 18, fontWeight: 700 }}>
          {topic.topic}
        </h3>
      </div>
      <div style={{ display: "flex", gap: 8, padding: "0 16px 12px" }}>
        {["definition", "explanation"].map((tab) => (
          <button
            key={tab}
            onClick={() => setView(tab)}
            style={{
              padding: "5px 14px", borderRadius: 20, border: "1px solid",
              borderColor: view === tab ? "#6366f1" : "rgba(99,102,241,0.3)",
              background: view === tab ? "rgba(99,102,241,0.3)" : "transparent",
              color: view === tab ? "#a5b4fc" : "#64748b",
              fontSize: 12, fontWeight: 600, cursor: "pointer",
            }}
          >
            {tab === "definition" ? "📖 Definition" : "💡 Explanation"}
          </button>
        ))}
      </div>
      <div style={{ padding: "16px", color: "#cbd5e1", fontSize: 14, lineHeight: 1.75 }}>
        <button
          onClick={handleReadAloud}
          style={{
            float: "right", 
            background: speaking ? "rgba(239,68,68,0.8)" : "rgba(34,197,94,0.8)", 
            border: "none", borderRadius: 6, padding: "6px 12px", color: "white",
            fontSize: 12, cursor: "pointer", marginBottom: 12,
          }}
          disabled={speaking}
        >
          {speaking ? "🔊 Speaking..." : "🔈 Read Aloud"}
        </button>
        {view === "definition" ? topic.definition : topic.explanation}
      </div>
    </div>
  );
}

// ─── VISUAL MODE (UNCHANGED) ──────────────────────
function VisualMode() {
  const [messages, setMessages] = useState([
    { id: 1, role: "ai", content: "👋 Welcome to Visual Mode! Click 'AI Learning Demo' to see the video!", type: "text" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    const userMsg = { id: Date.now(), role: "user", content: input.trim(), type: "text" };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    setTimeout(() => {
      const aiResponse = {
        id: Date.now() + 1,
        role: "ai",
        content: "Here's your AI Learning video! 🎥",
        type: "video",
        videoUrl: DEMO_VIDEO,
        topic: "AI Learning"
      };
      setMessages(prev => [...prev, aiResponse]);
      setLoading(false);
    }, 1200);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div style={{ padding: "40px 20px", maxWidth: "900px", margin: "0 auto" }}>
      <h2 style={{ textAlign: "center", color: "#e2e8f0", marginBottom: 20 }}>👁️ Visual Mode</h2>
      
      <div style={{
        background: "rgba(15,23,42,0.95)",
        borderRadius: "20px",
        border: "1px solid rgba(99,102,241,0.3)",
        overflow: "hidden",
        boxShadow: "0 20px 40px rgba(0,0,0,0.3)"
      }}>
        <div style={{ height: "400px", overflowY: "auto", padding: "20px", background: "rgba(15,23,42,0.8)" }}>
          {messages.map((msg) => (
            <div key={msg.id} style={{
              marginBottom: "16px",
              display: "flex",
              justifyContent: msg.role === "user" ? "flex-end" : "flex-start"
            }}>
              <div style={{
                maxWidth: "70%",
                padding: "16px 20px",
                borderRadius: "20px",
                background: msg.role === "user" ? "rgba(34,197,94,0.2)" : "rgba(99,102,241,0.2)",
                border: `1px solid ${msg.role === "user" ? "rgba(34,197,94,0.4)" : "rgba(99,102,241,0.4)"}`,
                color: "#e2e8f0"
              }}>
                {msg.type === "video" ? (
                  <div>
                    <video 
                      controls 
                      width="100%" 
                      height="200"
                      style={{ borderRadius: "12px", marginBottom: "12px" }}
                      poster="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=240&fit=crop"
                    >
                      <source src={msg.videoUrl} type="video/mp4" />
                    </video>
                    <div style={{ padding: "12px", background: "rgba(99,102,241,0.15)", borderRadius: "8px" }}>
                      <h4 style={{ margin: "0 0 8px 0", color: "#818cf8" }}>{msg.topic}</h4>
                      <p style={{ margin: 0, color: "#cbd5e1" }}>AI Learning Demo Video</p>
                    </div>
                  </div>
                ) : msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: "flex", justifyContent: "flex-start" }}>
              <div style={{ padding: "20px", background: "rgba(99,102,241,0.2)", borderRadius: "20px" }}>
                <div style={{ display: "flex", gap: "4px" }}>
                  <div style={{ width: "8px", height: "8px", background: "#6366f1", borderRadius: "50%", animation: "pulse 1.5s infinite" }}></div>
                  <div style={{ width: "8px", height: "8px", background: "#6366f1", borderRadius: "50%", animation: "pulse 1.5s 0.2s infinite" }}></div>
                  <div style={{ width: "8px", height: "8px", background: "#6366f1", borderRadius: "50%", animation: "pulse 1.5s 0.4s infinite" }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div style={{ display: "flex", gap: "12px", padding: "20px", background: "rgba(30,27,75,0.95)" }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            placeholder='Type your message...'
            style={{
              flex: 1, padding: "16px", borderRadius: "20px", border: "1px solid rgba(99,102,241,0.3)",
              background: "rgba(15,23,42,0.8)", color: "#e2e8f0", resize: "none", fontSize: "15px"
            }}
            rows="2"
          />
          <button onClick={handleSend} disabled={!input.trim() || loading} style={{
            width: "50px", height: "50px", borderRadius: "50%", border: "none",
            background: "rgba(99,102,241,0.8)", color: "white", fontSize: "18px", cursor: "pointer"
          }}>
            ➤
          </button>
        </div>
      </div>

      <div style={{ textAlign: "center", marginTop: "24px" }}>
        <button 
          onClick={() => {
            setInput("show ai learning video");
            handleSend();
          }}
          style={{
            padding: "12px 24px", background: "rgba(99,102,241,0.9)", color: "white",
            border: "none", borderRadius: "25px", cursor: "pointer", fontWeight: "600"
          }}
        >
          🎥 Show AI Learning Video
        </button>
      </div>
    </div>
  );
}

// ─── NEW VOICE MODE (Left Text + Auto Explanation) ──────────────────────
function VoiceMode() {
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [statusMsg, setStatusMsg] = useState("Click 🎤 to start speaking...");
  const [matchedTopic, setMatchedTopic] = useState(null);
  const [error, setError] = useState("");

  const { listening, supported: sttSupported, start, stop } = useSpeechToText({
    onResult: ({ interim, final }) => {
      if (final) {
        setInterimText("");
        handleFinalTranscript(final);
      } else if (interim) {
        setInterimText(interim);
        setStatusMsg("🎙️ Listening...");
      }
    },
    onError: (err) => {
      setError(`Error: ${err}`);
      setStatusMsg("❌ Try again");
    },
  });

  const handleFinalTranscript = async (text) => {
    setTranscript(text);
    setStatusMsg("🔍 Searching...");
    
    const result = await findTopicWithAI(text);
    const found = result.id ? aiDatabase.find(t => t.id === result.id) : null;
    
    if (found) {
      setMatchedTopic(found);
      setStatusMsg(`✅ Found: "${found.topic}" (Speaking explanation)`);
    } else {
      setMatchedTopic(null);
      setStatusMsg("❓ No match. Try 'AI' or 'neural networks'");
    }
  };

  const handleMicClick = () => {
    setError("");
    if (listening) {
      stop();
      setStatusMsg("⏹️ Stopped");
    } else {
      setTranscript("");
      setInterimText("");
      setMatchedTopic(null);
      start();
    }
  };

  if (!sttSupported) {
    return (
      <div style={{ textAlign: "center", padding: "40px", color: "#f97316" }}>
        <h2>🔊 Voice Mode</h2>
        <p>Speech Recognition not supported</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", gap: "40px", padding: "40px 20px", maxWidth: "1200px", margin: "0 auto", alignItems: "flex-start" }}>
      {/* LEFT: Voice Controls + Status */}
      <div style={{ flex: "0 0 300px", textAlign: "center" }}>
        <h2 style={{ color: "#e2e8f0", marginBottom: "30px" }}>🎤 Voice Control</h2>
        
        <div
          onClick={handleMicClick}
          style={{
            width: "140px", height: "140px", borderRadius: "50%",
            background: listening ? "#ef4444" : "rgba(99,102,241,0.4)",
            margin: "0 auto 30px", cursor: "pointer", display: "flex",
            alignItems: "center", justifyContent: "center", fontSize: "50px",
            border: "4px solid rgba(99,102,241,0.6)",
            boxShadow: "0 10px 30px rgba(99,102,241,0.3)"
          }}
        >
          {listening ? "🔴" : "🎤"}
        </div>

        <div style={{ 
          background: "rgba(255,255,255,0.05)", padding: "20px", borderRadius: "16px",
          borderLeft: "4px solid #6366f1", minHeight: "120px", textAlign: "left"
        }}>
          <div style={{ fontSize: "14px", color: "#94a3b8", marginBottom: "12px" }}>Status:</div>
          <div style={{ fontSize: "16px", color: "#818cf8", fontWeight: "500" }}>{statusMsg}</div>
          
          {transcript && (
            <div style={{ marginTop: "16px", padding: "12px", background: "rgba(59,130,246,0.2)", borderRadius: "8px", fontSize: "14px" }}>
              You said: "{transcript}"
            </div>
          )}
          
          {interimText && (
            <div style={{ marginTop: "8px", fontStyle: "italic", color: "#94a3b8", fontSize: "14px" }}>
              Listening: {interimText}
            </div>
          )}
        </div>

        {error && (
          <div style={{ marginTop: "16px", color: "#ef4444", fontSize: "14px" }}>
            {error}
          </div>
        )}
      </div>

      {/* RIGHT: Knowledge Base Results */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h2 style={{ color: "#e2e8f0", marginBottom: "20px", textAlign: "center" }}>💡 Knowledge Base</h2>
        {matchedTopic ? (
          <AnswerCard 
            topic={matchedTopic} 
            onClose={() => setMatchedTopic(null)} 
            autoSpeakExplanation={true}
          />
        ) : (
          <div style={{
            textAlign: "center",
            color: "#64748b",
            padding: "60px 20px",
            background: "rgba(255,255,255,0.03)",
            borderRadius: "16px",
            border: "2px dashed rgba(99,102,241,0.3)"
          }}>
            <div style={{ fontSize: "48px", marginBottom: "20px" }}>🔍</div>
            <div style={{ fontSize: "18px", marginBottom: "12px" }}>Say something about:</div>
            <div style={{ fontSize: "16px", opacity: 0.8 }}>
              - "What is AI?"<br/>
              - "Neural networks"<br/>
              - "Deep learning"
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── NEW HYBRID MODE (Voice + Video + Text) ──────────────────────
function HybridMode() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { id: 1, role: "ai", content: "🎉 Hybrid Mode Active! Voice + Chat + Video + Knowledge!", type: "text" }
  ]);
  const [matchedTopic, setMatchedTopic] = useState(null);
  const [listening, setListeningState] = useState(false);
  const [statusMsg, setStatusMsg] = useState("Click 🎤 or type...");
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const { speak } = useTextToSpeech();

  // Voice recognition for hybrid
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        }
      }
      if (final) {
        setInput(final);
        handleSend(final);
      }
    };

    recognitionRef.current = recognition;
  }, []);

  const startVoice = () => {
    if (recognitionRef.current && !listening) {
      recognitionRef.current.start();
      setListeningState(true);
      setStatusMsg("🎙️ Listening...");
    }
  };

  const stopVoice = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setListeningState(false);
      setStatusMsg("Click 🎤 or type...");
    }
  };

  const handleVoiceClick = () => {
    if (listening) stopVoice();
    else startVoice();
  };

  const handleSend = async (text = input) => {
    if (!text.trim()) return;
    
    const userMsg = { id: Date.now(), role: "user", content: text.trim(), type: "text" };
    setMessages(prev => [...prev, userMsg]);
    setInput("");

    // Check for knowledge base match
    const result = await findTopicWithAI(text);
    const found = result.id ? aiDatabase.find(t => t.id === result.id) : null;
    
    if (found) {
      setMatchedTopic(found);
      speak(`Found ${found.topic}. Here's the explanation: ${found.explanation.substring(0, 100)}...`);
    }

    // Always add video response for demo
    setTimeout(() => {
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: "ai",
        content: "🎥 Here's a related AI learning video!",
        type: "video",
        videoUrl: DEMO_VIDEO
      }]);
    }, 800);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div style={{ padding: "40px 20px", maxWidth: "1200px", margin: "0 auto" }}>
      <h1 style={{ textAlign: "center", color: "#e2e8f0", marginBottom: "40px", fontSize: "36px" }}>
        🔗 Hybrid Mode - Voice + Video + Text + Knowledge
      </h1>

      <div style={{ display: "flex", gap: "24px", alignItems: "flex-start" }}>
        {/* LEFT: Chat + Voice */}
        <div style={{ flex: 1 }}>
          <div style={{ 
            display: "flex", gap: "12px", marginBottom: "20px", justifyContent: "center" 
          }}>
            <button 
              onClick={handleVoiceClick}
              style={{
                width: "60px", height: "60px", borderRadius: "50%",
                border: "none", background: listening ? "#ef4444" : "rgba(99,102,241,0.8)",
                color: "white", fontSize: "24px", cursor: "pointer"
              }}
            >
              {listening ? "⏹️" : "🎤"}
            </button>
            <span style={{ alignSelf: "center", color: "#818cf8", fontWeight: "500" }}>
              {statusMsg}
            </span>
          </div>

          <div style={{ 
            height: "400px", overflowY: "auto", background: "rgba(15,23,42,0.95)",
            borderRadius: "20px", padding: "20px", border: "1px solid rgba(99,102,241,0.3)"
          }}>
            {messages.map(msg => (
              <div key={msg.id} style={{ 
                marginBottom: "16px", 
                display: "flex", 
                justifyContent: msg.role === "user" ? "flex-end" : "flex-start" 
              }}>
                <div style={{
                  maxWidth: "70%", padding: "16px 20px", borderRadius: "20px",
                  background: msg.role === "user" ? "rgba(34,197,94,0.2)" : "rgba(99,102,241,0.2)",
                  border: `1px solid ${msg.role === "user" ? "rgba(34,197,94,0.4)" : "rgba(99,102,241,0.4)"}`,
                  color: "#e2e8f0"
                }}>
                  {msg.type === "video" ? (
                    <video 
                      controls 
                      autoPlay 
                      muted={false}
                      width="100%" 
                      height="180"
                      style={{ borderRadius: "12px" }}
                      poster="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=240&fit=crop"
                    >
                      <source src={msg.videoUrl} type="video/mp4" />
                    </video>
                  ) : msg.content}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Type or use voice..."
              style={{
                flex: 1, padding: "16px", borderRadius: "20px", border: "1px solid rgba(99,102,241,0.3)",
                background: "rgba(15,23,42,0.8)", color: "#e2e8f0", fontSize: "15px"
              }}
            />
            <button onClick={() => handleSend()} style={{
              padding: "16px 20px", background: "rgba(99,102,241,0.8)", color: "white",
              border: "none", borderRadius: "20px", cursor: "pointer", fontWeight: "600"
            }}>
              Send
            </button>
          </div>
        </div>

        {/* RIGHT: Knowledge Base */}
        <div style={{ flex: "0 0 400px" }}>
          <h3 style={{ color: "#818cf8", marginBottom: "20px", textAlign: "center" }}>💡 AI Knowledge</h3>
          {matchedTopic ? (
            <AnswerCard topic={matchedTopic} onClose={() => setMatchedTopic(null)} autoSpeakExplanation={true} />
          ) : (
            <div style={{
              textAlign: "center", color: "#64748b", padding: "40px 20px",
              background: "rgba(255,255,255,0.03)", borderRadius: "16px",
              border: "2px dashed rgba(99,102,241,0.3)"
            }}>
              <div style={{ fontSize: "32px", marginBottom: "16px" }}>🔍</div>
              <div style={{ fontSize: "16px", marginBottom: "20px" }}>Ask about AI topics:</div>
              <div style={{ fontSize: "14px", lineHeight: 1.6 }}>
                - "What is AI?"<br/>
                - "Neural networks"<br/>
                - "Deep learning"
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── WELCOME SCREEN (unchanged) ──────────────────────
function VoiceWelcomeScreen({ onSetMode }) {
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [status, setStatus] = useState("waiting");

  const { listening: sttListening, supported: sttSupported, start, stop } = useSpeechToText({
    onResult: ({ interim, final }) => {
      if (final) {
        setInterimText("");
        handleVoiceCommand(final);
      } else {
        setInterimText(interim);
      }
    },
  });

  const { speak } = useTextToSpeech();

  useEffect(() => {
    speak("Welcome! Click mic and say voice, visual, or hybrid!", { rate: 0.9 });
  }, [speak]);

  const handleVoiceCommand = (text) => {
    setTranscript(text);
    const detectedMode = detectModePreference(text);
    if (detectedMode) {
      speak(`Switching to ${detectedMode} mode!`);
      setTimeout(() => onSetMode(detectedMode), 1200);
    } else {
      speak("Say voice, visual, or hybrid");
    }
  };

  const toggleListening = () => {
    if (sttListening) stop();
    else start();
  };

  return (
    <div style={{ textAlign: "center", padding: "60px 20px", color: "#e2e8f0" }}>
      <h1 style={{ fontSize: "48px", marginBottom: "30px", background: "linear-gradient(45deg, #6366f1, #a5b4fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
        🤖 AI Nexus
      </h1>
      
      <div style={{
        background: "rgba(99,102,241,0.15)", borderRadius: "20px", padding: "40px",
        border: "3px solid rgba(99,102,241,0.3)", maxWidth: "500px", margin: "0 auto 40px",
        boxShadow: "0 20px 40px rgba(99,102,241,0.1)"
      }}>
        <div style={{ fontSize: "24px", fontWeight: "700", color: "#818cf8", marginBottom: "30px" }}>
          Choose Your Mode
        </div>
        
        <div onClick={toggleListening} style={{
          width: "140px", height: "140px", borderRadius: "50%", margin: "0 auto 30px",
          background: sttListening ? "#ef4444" : "rgba(99,102,241,0.4)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "60px", cursor: "pointer", border: "4px solid rgba(99,102,241,0.6)"
        }}>
          {sttListening ? "🔴" : "🎤"}
        </div>

        <div style={{ color: "#818cf8", fontSize: "18px" }}>
          Say: "voice mode", "visual", or "hybrid"
        </div>
        
        {transcript && (
          <div style={{
            marginTop: "20px", padding: "16px", background: "rgba(59,130,246,0.2)",
            borderRadius: "12px", color: "#e2e8f0", textAlign: "left"
          }}>
            You said: "{transcript}"
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: "24px", justifyContent: "center", flexWrap: "wrap" }}>
        <button onClick={() => onSetMode("voice")} style={{ padding: "16px 32px", background: "rgba(99,102,241,0.8)", color: "white", border: "none", borderRadius: "25px", cursor: "pointer", fontSize: "18px", fontWeight: "600" }}>🎤 Voice</button>
        <button onClick={() => onSetMode("visual")} style={{ padding: "16px 32px", background: "rgba(99,102,241,0.8)", color: "white", border: "none", borderRadius: "25px", cursor: "pointer", fontSize: "18px", fontWeight: "600" }}>👁️ Visual</button>
        <button onClick={() => onSetMode("hybrid")} style={{ padding: "16px 32px", background: "rgba(99,102,241,0.8)", color: "white", border: "none", borderRadius: "25px", cursor: "pointer", fontSize: "18px", fontWeight: "600" }}>🔗 Hybrid</button>
      </div>
    </div>
  );
}

function detectModePreference(text) {
  const lowerText = text.toLowerCase();
  const modes = {
    voice: ["voice", "audio", "voice mode"],
    visual: ["visual", "text", "visual mode", "chat"],
    hybrid: ["hybrid", "hybrid mode"]
  };

  for (const [mode, keywords] of Object.entries(modes)) {
    if (keywords.some(keyword => lowerText.includes(keyword))) return mode;
  }
  return null;
}

async function findTopicWithAI(userQuestion) {
  const lowerQ = userQuestion.toLowerCase();
  for (const topic of aiDatabase) {
    if (topic.keywords.some(kw => lowerQ.includes(kw.toLowerCase()))) {
      return { id: topic.id };
    }
  }
  return { id: null };
}

// ─── APP ROOT ──────────────────────
export default function App() {
  const [mode, setMode] = useState(null);

  return (
    <div style={{ 
      minHeight: "100vh", 
      background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)",
      color: "#e2e8f0",
      fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif"
    }}>
      <div style={{
        position: "sticky", top: 0, background: "rgba(15,23,42,0.95)",
        backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(99,102,241,0.2)", zIndex: 100
      }}>
        <div style={{
          maxWidth: "1200px", margin: "0 auto", padding: "16px 24px",
          display: "flex", justifyContent: "space-between", alignItems: "center"
        }}>
          <div style={{ 
            fontSize: "28px", fontWeight: "800",
            background: "linear-gradient(45deg, #6366f1, #a5b4fc)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", cursor: "pointer"
          }} onClick={() => setMode(null)}>
            🤖 AI Nexus
          </div>
          <div style={{ display: "flex", gap: "12px" }}>
            <button onClick={() => setMode("voice")} style={{ padding: "8px 16px", background: "rgba(99,102,241,0.2)", borderRadius: "20px", color: "#818cf8", border: "none", cursor: "pointer" }}>🎤 Voice</button>
            <button onClick={() => setMode("visual")} style={{ padding: "8px 16px", background: "rgba(99,102,241,0.2)", borderRadius: "20px", color: "#818cf8", border: "none", cursor: "pointer" }}>👁️ Visual</button>
            <button onClick={() => setMode("hybrid")} style={{ padding: "8px 16px", background: "rgba(99,102,241,0.2)", borderRadius: "20px", color: "#818cf8", border: "none", cursor: "pointer" }}>🔗 Hybrid</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px" }}>
        {!mode && <VoiceWelcomeScreen onSetMode={setMode} />}
        {mode === "voice" && <VoiceMode />}
        {mode === "visual" && <VisualMode />}
        {mode === "hybrid" && <HybridMode />}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.1); }
        }
        @keyframes typing {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-10px); }
        }
      `}</style>
    </div>
  );
}