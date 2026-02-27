import { useState, useRef, useCallback } from "react";

const CATEGORY_CONTEXT: Record<string, string> = {
  selfie: "una selfie o foto de perfil de una persona",
  pets: "una foto con mascotas o animales",
  food: "una foto de comida o bebidas",
  travel: "una foto de viaje o paisaje",
  sports: "una foto de deporte o actividad física",
  art: "una foto de arte, música o creatividad",
  nature: "una foto de naturaleza",
  group: "una foto grupal o social",
  general: "una foto interesante",
};

const TONE_CONFIG: Record<string, { label: string; emoji: string; color: string; desc: string }> = {
  witty: { label: "Ingenioso / Divertido", emoji: "😄", color: "#FFD166", desc: "Humor inteligente que hace reír" },
  observant: { label: "Observador / Detallista", emoji: "🔍", color: "#06D6A0", desc: "Notas algo único que pocos verían" },
  bold: { label: "Atrevido pero Respetuoso", emoji: "🔥", color: "#EF476F", desc: "Directo y con confianza, nunca vulgar" },
};

interface Results {
  witty: string;
  observant: string;
  bold: string;
  context_detected?: string;
}

const IceBreakerApp: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File | null) => {
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    setImage(url);
    setResults(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = (e.target?.result as string).split(",")[1];
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  }, [handleFile]);

  const generateIcebreakers = async () => {
    if (!image && !description.trim()) {
      setError("Sube una imagen o escribe una descripción primero.");
      return;
    }
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const contextDesc = description.trim() ? description.trim() : CATEGORY_CONTEXT[category];

      const systemPrompt = `Eres un experto en psicología social y comunicación interpersonal con un talento especial para crear openers o "rompe hielos" para ligar. Tu especialidad es crear comentarios que son creativos, memorables, y nada clichés. Evitas frases genéricas como "eres muy guapa/o" o "¿eres de aquí?". En cambio, creas comentarios contextuales, específicos y originales.

Debes generar exactamente 3 comentarios, uno por cada tono:
1. INGENIOSO/DIVERTIDO: Humor inteligente, un juego de palabras o una observación graciosa. Debe hacer reír.
2. OBSERVADOR/DETALLISTA: Notar algo específico y único en la imagen/situación que la mayoría pasaría por alto. Muestra inteligencia emocional.
3. ATREVIDO/RESPETUOSO: Directo y con confianza, puede ser ligeramente coqueto pero nunca vulgar ni irrespetuoso. Transmite seguridad.

Responde SOLO en formato JSON así:
{
  "witty": "comentario ingenioso aquí",
  "observant": "comentario observador aquí", 
  "bold": "comentario atrevido aquí",
  "context_detected": "breve descripción de lo que detectaste en la imagen (1 frase)"
}`;

      const userContent = imageBase64
        ? [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
            { type: "text", text: `Analiza esta imagen y genera 3 rompe hielos para ligar. Contexto adicional: "${contextDesc}". Categoría: ${category}.` },
          ]
        : `Genera 3 rompe hielos para ligar basado en esta descripción: "${contextDesc}". Categoría: ${category}.`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: [{ role: "user", content: userContent }],
        }),
      });

      const data = await response.json();
      const text = (data.content as Array<{ text?: string }>).map((c) => c.text || "").join("");
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed: Results = JSON.parse(clean);
      setResults(parsed);
    } catch (err) {
      setError("Algo salió mal generando los icebreakers. Intenta de nuevo.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div style={styles.root}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,400&family=DM+Sans:wght@300;400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .upload-zone { border: 2px dashed rgba(255,255,255,0.15); border-radius: 16px; padding: 40px 20px; text-align: center; cursor: pointer; transition: all 0.3s ease; background: rgba(255,255,255,0.02); }
        .upload-zone:hover, .upload-zone.drag-over { border-color: #FFD166; background: rgba(255,209,102,0.05); transform: scale(1.01); }
        .btn-main { background: linear-gradient(135deg, #FFD166, #EF476F); border: none; border-radius: 50px; color: #0D0D0D; font-family: 'DM Sans', sans-serif; font-weight: 500; font-size: 16px; padding: 16px 40px; cursor: pointer; width: 100%; transition: all 0.3s ease; }
        .btn-main:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 12px 40px rgba(239,71,111,0.4); }
        .btn-main:disabled { opacity: 0.5; cursor: not-allowed; }
        .card-result { border-radius: 16px; padding: 24px; margin-bottom: 16px; transition: transform 0.2s ease; animation: slideUp 0.4s ease forwards; opacity: 0; }
        .card-result:nth-child(1) { animation-delay: 0.1s; } .card-result:nth-child(2) { animation-delay: 0.25s; } .card-result:nth-child(3) { animation-delay: 0.4s; }
        .card-result:hover { transform: translateX(4px); }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .copy-btn { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color: white; border-radius: 8px; padding: 6px 14px; font-size: 12px; cursor: pointer; font-family: 'DM Sans', sans-serif; transition: all 0.2s; }
        .copy-btn:hover { background: rgba(255,255,255,0.2); }
        .cat-btn { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: rgba(255,255,255,0.6); border-radius: 50px; padding: 8px 16px; font-size: 13px; cursor: pointer; font-family: 'DM Sans', sans-serif; transition: all 0.2s; white-space: nowrap; }
        .cat-btn.active, .cat-btn:hover { border-color: #FFD166; color: #FFD166; background: rgba(255,209,102,0.1); }
        .pulse { animation: pulse 1.5s ease-in-out infinite; }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        textarea { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: white; border-radius: 12px; padding: 14px; font-family: 'DM Sans', sans-serif; font-size: 14px; width: 100%; resize: none; outline: none; transition: border-color 0.2s; }
        textarea::placeholder { color: rgba(255,255,255,0.3); }
        textarea:focus { border-color: rgba(255,209,102,0.5); }
      `}</style>

      <div style={styles.bgOrb1} />
      <div style={styles.bgOrb2} />

      <div style={styles.container}>
        <div style={styles.header}>
          <div style={styles.badge}>✨ Powered by AI</div>
          <h1 style={styles.title}>
            Ice<em style={{ fontStyle: "italic", color: "#FFD166" }}>Breaker</em>
          </h1>
          <p style={styles.subtitle}>
            Sube una foto y genera 3 comentarios únicos para romper el hielo — sin clichés, con estilo.
          </p>
        </div>

        <div
          className={`upload-zone ${dragOver ? "drag-over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => fileRef.current?.click()}
        >
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
          {image ? (
            <div>
              <img src={image} alt="preview" style={{ maxHeight: 200, maxWidth: "100%", borderRadius: 12, objectFit: "cover", marginBottom: 12 }} />
              <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 13 }}>Click para cambiar imagen</p>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📸</div>
              <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 15, marginBottom: 6 }}>Arrastrá una imagen o hacé click para subir</p>
              <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13 }}>Selfies, paisajes, comida, mascotas...</p>
            </div>
          )}
        </div>

        <div style={styles.divider}>
          <div style={styles.dividerLine} />
          <span style={styles.dividerText}>o describí la situación</span>
          <div style={styles.dividerLine} />
        </div>

        <textarea rows={3} placeholder="Ej: 'Foto en la cima de una montaña con vista espectacular'..."
          value={description} onChange={(e) => setDescription(e.target.value)} />

        <div style={{ marginTop: 20 }}>
          <p style={styles.label}>Categoría de la foto</p>
          <div style={styles.catGrid}>
            {[
              { key: "selfie", icon: "🤳", label: "Selfie" },
              { key: "travel", icon: "✈️", label: "Viaje" },
              { key: "food", icon: "🍽️", label: "Comida" },
              { key: "pets", icon: "🐾", label: "Mascotas" },
              { key: "sports", icon: "⚽", label: "Deporte" },
              { key: "art", icon: "🎨", label: "Arte" },
              { key: "nature", icon: "🌿", label: "Naturaleza" },
              { key: "group", icon: "👥", label: "Grupal" },
            ].map(({ key, icon, label }) => (
              <button key={key} className={`cat-btn ${category === key ? "active" : ""}`} onClick={() => setCategory(key)}>
                {icon} {label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 28 }}>
          <button className="btn-main" onClick={generateIcebreakers} disabled={loading}>
            {loading ? <span className="pulse">Generando magia... ✨</span> : "🧊 Romper el Hielo"}
          </button>
        </div>

        {error && <div style={styles.errorBox}>⚠️ {error}</div>}

        {results && (
          <div style={{ marginTop: 36 }}>
            {results.context_detected && (
              <p style={styles.contextDetected}>🔎 Detecté: <em>{results.context_detected}</em></p>
            )}
            <h2 style={styles.resultsTitle}>Tus Icebreakers</h2>
            {Object.entries(TONE_CONFIG).map(([key, tone]) => (
              <div key={key} className="card-result" style={{
                background: `linear-gradient(135deg, rgba(${key === "witty" ? "255,209,102" : key === "observant" ? "6,214,160" : "239,71,111"}, 0.1), rgba(${key === "witty" ? "255,209,102" : key === "observant" ? "6,214,160" : "239,71,111"}, 0.03))`,
                border: `1px solid rgba(${key === "witty" ? "255,209,102" : key === "observant" ? "6,214,160" : "239,71,111"}, 0.25)`,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                      <span style={{ fontSize: 20 }}>{tone.emoji}</span>
                      <div>
                        <div style={{ color: tone.color, fontSize: 12, fontWeight: 500, letterSpacing: 1, textTransform: "uppercase" }}>{tone.label}</div>
                        <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 11 }}>{tone.desc}</div>
                      </div>
                    </div>
                    <p style={styles.resultText}>"{results[key as keyof Results]}"</p>
                  </div>
                  <button className="copy-btn" onClick={() => copyToClipboard(results[key as keyof Results] as string)}>📋 Copiar</button>
                </div>
              </div>
            ))}
            <button style={styles.regenBtn} onClick={generateIcebreakers}>🔄 Generar otros 3</button>
          </div>
        )}

        <p style={styles.footer}>Úsalo con respeto · La confianza es el mejor icebreaker</p>
      </div>
    </div>
  );
};

export default IceBreakerApp;

const styles: Record<string, React.CSSProperties> = {
  root: { minHeight: "100vh", background: "#0D0D0D", fontFamily: "'DM Sans', sans-serif", position: "relative", overflow: "hidden" },
  bgOrb1: { position: "fixed", top: -200, right: -200, width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle, rgba(239,71,111,0.12) 0%, transparent 70%)", pointerEvents: "none" },
  bgOrb2: { position: "fixed", bottom: -200, left: -200, width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,209,102,0.08) 0%, transparent 70%)", pointerEvents: "none" },
  container: { maxWidth: 560, margin: "0 auto", padding: "40px 24px 60px", position: "relative", zIndex: 1 },
  header: { textAlign: "center", marginBottom: 36 },
  badge: { display: "inline-block", background: "rgba(255,209,102,0.1)", border: "1px solid rgba(255,209,102,0.3)", color: "#FFD166", borderRadius: 50, padding: "6px 16px", fontSize: 12, letterSpacing: 1, marginBottom: 16 },
  title: { fontFamily: "'Playfair Display', serif", fontSize: 52, fontWeight: 700, color: "white", lineHeight: 1.1, marginBottom: 14 },
  subtitle: { color: "rgba(255,255,255,0.5)", fontSize: 15, lineHeight: 1.6, maxWidth: 380, margin: "0 auto" },
  divider: { display: "flex", alignItems: "center", gap: 12, margin: "20px 0" },
  dividerLine: { flex: 1, height: 1, background: "rgba(255,255,255,0.08)" },
  dividerText: { color: "rgba(255,255,255,0.3)", fontSize: 13, whiteSpace: "nowrap" },
  label: { color: "rgba(255,255,255,0.5)", fontSize: 13, marginBottom: 10, letterSpacing: 0.5 },
  catGrid: { display: "flex", flexWrap: "wrap", gap: 8 },
  errorBox: { background: "rgba(239,71,111,0.1)", border: "1px solid rgba(239,71,111,0.3)", color: "#EF476F", borderRadius: 12, padding: "14px 18px", marginTop: 16, fontSize: 14 },
  contextDetected: { color: "rgba(255,255,255,0.4)", fontSize: 13, marginBottom: 16 },
  resultsTitle: { fontFamily: "'Playfair Display', serif", color: "white", fontSize: 26, marginBottom: 20 },
  resultText: { color: "rgba(255,255,255,0.85)", fontSize: 15, lineHeight: 1.6 },
  regenBtn: { background: "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.5)", borderRadius: 50, padding: "12px 28px", fontSize: 14, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", marginTop: 8, width: "100%" },
  footer: { textAlign: "center", color: "rgba(255,255,255,0.2)", fontSize: 12, marginTop: 48 },
};

