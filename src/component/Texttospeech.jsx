import { useState, useEffect, useRef } from "react";
import "./TextToSpeech.css";

const RATE_DEFAULT = 1.0;
const PITCH_DEFAULT = 1.0;
const VOL_DEFAULT = 1.0;

export default function TextToSpeech() {
  const [text, setText] = useState(
    "The Web Speech API lets you convert text to spoken audio directly in the browser — no backend required."
  );
  const [voices, setVoices] = useState([]);
  const [filteredVoices, setFilteredVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [langFilter, setLangFilter] = useState("");
  const [langs, setLangs] = useState([]);
  const [rate, setRate] = useState(RATE_DEFAULT);
  const [pitch, setPitch] = useState(PITCH_DEFAULT);
  const [volume, setVolume] = useState(VOL_DEFAULT);
  const [status, setStatus] = useState("ready"); // ready | speaking | paused | stopped
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);

  const synth = useRef(window.speechSynthesis);

  /* ── Load voices ── */
  useEffect(() => {
    const load = () => {
      const v = synth.current.getVoices();
      setVoices(v);
      const uniqueLangs = [...new Set(v.map((x) => x.lang.split("-")[0]))].sort();
      setLangs(uniqueLangs);
      setFilteredVoices(v);
      if (v.length > 0) setSelectedVoice(v[0].name);
    };

    load();
    if (typeof synth.current.onvoiceschanged !== "undefined") {
      synth.current.onvoiceschanged = load;
    }
  }, []);

  /* ── Filter voices by language ── */
  useEffect(() => {
    const filtered = langFilter
      ? voices.filter((v) => v.lang.startsWith(langFilter))
      : voices;
    setFilteredVoices(filtered);
    if (filtered.length > 0) setSelectedVoice(filtered[0].name);
  }, [langFilter, voices]);

  /* ── Speak ── */
  const speak = () => {
    if (!text.trim()) return;
    synth.current.cancel();
    setPaused(false);

    const utter = new SpeechSynthesisUtterance(text);
    const voice = voices.find((v) => v.name === selectedVoice);
    if (voice) utter.voice = voice;
    utter.rate = rate;
    utter.pitch = pitch;
    utter.volume = volume;

    utter.onstart = () => setStatus("speaking");
    utter.onend = () => { setStatus("ready"); setPaused(false); };
    utter.onerror = () => { setStatus("ready"); setPaused(false); };

    synth.current.speak(utter);
  };

  /* ── Pause / Resume ── */
  const pauseResume = () => {
    if (!paused) {
      synth.current.pause();
      setPaused(true);
      setStatus("paused");
    } else {
      synth.current.resume();
      setPaused(false);
      setStatus("speaking");
    }
  };

  /* ── Stop ── */
  const stop = () => {
    synth.current.cancel();
    setPaused(false);
    setStatus("stopped");
    setTimeout(() => setStatus("ready"), 800);
  };

  /* ── Copy code ── */
  const copyCode = () => {
    navigator.clipboard.writeText(generatedCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  /* ── Generated code snippet ── */
  const previewText = text.slice(0, 60) + (text.length > 60 ? "…" : "");
  const generatedCode = `const synth = window.speechSynthesis;
const voices = synth.getVoices();

const utter = new SpeechSynthesisUtterance('${previewText.replace(/'/g, "\\'")}');
utter.voice  = voices.find(v => v.name === '${selectedVoice}');
utter.rate   = ${rate.toFixed(1)};   // 0.5 – 2.0
utter.pitch  = ${pitch.toFixed(1)};  // 0.0 – 2.0
utter.volume = ${volume.toFixed(1)}; // 0.0 – 1.0

utter.onstart = () => console.log('Speaking…');
utter.onend   = () => console.log('Done');
utter.onerror = (e) => console.error(e.error);

synth.speak(utter);`;

  const isSpeaking = status === "speaking" || status === "paused";

  return (
    <div className="tts-wrapper">
      {/* ── Stats ── */}
      <div className="tts-stats">
        <div className="tts-stat-card">
          <span className="tts-stat-label">Engine</span>
          <span className="tts-stat-value">Web Speech API</span>
        </div>
        <div className="tts-stat-card">
          <span className="tts-stat-label">Voices available</span>
          <span className="tts-stat-value">{voices.length || "—"}</span>
        </div>
      </div>

      {/* ── Text input ── */}
      <textarea
        className="tts-textarea"
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste any text here…"
      />

      {/* ── Voice & Language ── */}
      <div className="tts-row-2">
        <div className="tts-field">
          <label className="tts-label">Voice</label>
          <select
            className="tts-select"
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
          >
            {filteredVoices.length > 0 ? (
              filteredVoices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))
            ) : (
              <option>No voices found</option>
            )}
          </select>
        </div>

        <div className="tts-field">
          <label className="tts-label">Language filter</label>
          <select
            className="tts-select"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
          >
            <option value="">All languages</option>
            {langs.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Sliders ── */}
      <div className="tts-row-3">
        <div className="tts-field">
          <label className="tts-label">Speed — {rate.toFixed(1)}x</label>
          <input
            type="range" min="0.5" max="2" step="0.1"
            value={rate}
            onChange={(e) => setRate(parseFloat(e.target.value))}
            className="tts-slider"
          />
        </div>
        <div className="tts-field">
          <label className="tts-label">Pitch — {pitch.toFixed(1)}</label>
          <input
            type="range" min="0" max="2" step="0.1"
            value={pitch}
            onChange={(e) => setPitch(parseFloat(e.target.value))}
            className="tts-slider"
          />
        </div>
        <div className="tts-field">
          <label className="tts-label">Volume — {volume.toFixed(1)}</label>
          <input
            type="range" min="0" max="1" step="0.05"
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="tts-slider"
          />
        </div>
      </div>

      {/* ── Buttons ── */}
      <div className="tts-btn-row">
        <button className="tts-btn tts-btn-speak" onClick={speak} disabled={isSpeaking}>
          ▶ Speak
        </button>
        <button className="tts-btn tts-btn-pause" onClick={pauseResume} disabled={!isSpeaking}>
          {paused ? "▶ Resume" : "⏸ Pause"}
        </button>
        <button className="tts-btn tts-btn-stop" onClick={stop} disabled={!isSpeaking}>
          ⏹ Stop
        </button>
        <button className="tts-btn tts-btn-copy" onClick={copyCode}>
          {copied ? "✓ Copied!" : "⧉ Copy code"}
        </button>
      </div>

      {/* ── Status ── */}
      <div className="tts-status">
        <span className={`tts-dot tts-dot--${status}`} />
        <span className="tts-status-text">
          {status === "ready" && "Ready"}
          {status === "speaking" && "Speaking…"}
          {status === "paused" && "Paused"}
          {status === "stopped" && "Stopped"}
        </span>
      </div>

      {/* ── Generated code ── */}
      <div className="tts-code-block">
        <p className="tts-label" style={{ marginBottom: 8 }}>Generated code</p>
        <pre className="tts-pre">{generatedCode}</pre>
      </div>
    </div>
  );
}