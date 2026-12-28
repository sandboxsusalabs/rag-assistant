import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  pipeline, AutoProcessor, AutoTokenizer, RawImage,
  CLIPVisionModelWithProjection, CLIPTextModelWithProjection,
} from "@huggingface/transformers";
import { extractText, DOC_EXT } from "./extract.js";

const PORT = process.env.PORT || 3000;
let llmUrl = process.env.OLLAMA_URL || "http://localhost:11434"; // the Colab notebook updates this at runtime
let llmGpu = ""; // GPU name reported by the Colab notebook (for display only)
// Which AI answers the questions:
//   "ollama" (default) = your own computer or a Colab GPU
//   "openai" = any cloud service with an OpenAI-compatible API (Gemini, Groq, OpenRouter...). Always on, nobody has to start anything.
const LLM_PROVIDER = process.env.LLM_PROVIDER || "ollama";
const useApi = LLM_PROVIDER === "openai";
const API_URL = (process.env.LLM_API_URL || "").replace(/\/$/, "");
const API_KEY = process.env.LLM_API_KEY || "";
const API_TEXT_MODEL = process.env.LLM_API_MODEL || "";
const API_VISION_MODEL = process.env.LLM_API_VISION_MODEL || API_TEXT_MODEL;
// Feature switches (all ON by default, so local use is unchanged). On a small free server, turn video off.
const ENABLE_VIDEO = process.env.ENABLE_VIDEO !== "false";
const ENABLE_IMAGES = process.env.ENABLE_IMAGES !== "false";
const USE_CLIP = ENABLE_IMAGES || ENABLE_VIDEO;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";   // secret that lets Colab register its link
const ORIGINS = (process.env.ALLOWED_ORIGIN || "").split(",").map((x) => x.trim()).filter(Boolean); // e.g. your Vercel URL
const DT = process.env.MODEL_DTYPE ? { dtype: process.env.MODEL_DTYPE } : {}; // MODEL_DTYPE=q8 -> smaller models, less RAM
const video = ENABLE_VIDEO ? await import("./video.js") : null; // ffmpeg code is only loaded when video is on
const LLM_MODEL = process.env.LLM_MODEL || "llava";          // sees images
const TEXT_MODEL = process.env.TEXT_MODEL || "llama3.2";     // answers from text
const WHISPER_MODEL = process.env.WHISPER_MODEL || "Xenova/whisper-base.en"; // speech -> text (English)
const DIR = {
  pdf: "data/pdfs", image: "data/images", video: "data/videos",
  frames: "data/frames", index: "data/index.json",
};
[DIR.pdf, DIR.image, DIR.video, DIR.frames].forEach((d) => fs.mkdirSync(d, { recursive: true }));

// ---------- 1. Models (downloaded once, then cached) ----------
console.log(useApi ? `AI: cloud API ${API_URL}, text model "${API_TEXT_MODEL || "NOT SET"}", key ${API_KEY ? "is set" : "NOT SET"}` : `AI: Ollama at ${llmUrl}`);
console.log("Loading models (first run downloads ~150 MB)...");
const CLIP = "Xenova/clip-vit-base-patch32";
const textModel = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", DT); // text -> 384 numbers
let clipProcessor, clipVision, clipTokenizer, clipText;
if (USE_CLIP) {
  clipProcessor = await AutoProcessor.from_pretrained(CLIP);
  clipVision = await CLIPVisionModelWithProjection.from_pretrained(CLIP, DT);       // image -> 512 numbers
  clipTokenizer = await AutoTokenizer.from_pretrained(CLIP);
  clipText = await CLIPTextModelWithProjection.from_pretrained(CLIP, DT);           // text -> 512 numbers
}
let whisper; // loaded only when the first video with sound is processed
const getWhisper = async () => (whisper ??= await pipeline("automatic-speech-recognition", WHISPER_MODEL, DT));

const embedDocText = async (t) => Array.from((await textModel(t, { pooling: "mean", normalize: true })).data);
const embedImage = async (raw) => {
  const { image_embeds } = await clipVision(await clipProcessor(raw));
  return Array.from(image_embeds.normalize(2, -1).data);
};
const embedClipText = async (t) => {
  const { text_embeds } = await clipText(clipTokenizer([t], { padding: true, truncation: true }));
  return Array.from(text_embeds.normalize(2, -1).data);
};

// ---------- 2. Vector index (saved in data/index.json) ----------
// kinds: pdf (document text), image, frame (video picture), speech (video talk), video (marker)
let index = fs.existsSync(DIR.index) ? JSON.parse(fs.readFileSync(DIR.index, "utf8")) : [];
const save = () => fs.writeFileSync(DIR.index, JSON.stringify(index));
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0); // normalized vectors -> cosine similarity
const search = (kinds, q, k) =>
  index.filter((i) => [].concat(kinds).includes(i.kind) && i.vec)
    .map(({ vec, ...rest }) => ({ ...rest, score: dot(vec, q) }))
    .sort((a, b) => b.score - a.score).slice(0, k);
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const ext = (f) => path.extname(f).toLowerCase();

function chunk(text, size = 800) {
  const out = []; let cur = "";
  const cut = (p) => { const o = []; for (let i = 0; i < p.length; i += size) o.push(p.slice(i, i + size)); return o; };
  for (const p of text.split(/\n\s*\n/).flatMap((p) => (p.length > size ? cut(p) : [p]))) {
    if (cur && (cur + p).length > size) { out.push(cur.trim()); cur = ""; }
    cur += p + "\n\n";
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

async function syncFolders() {
  const known = new Set(index.map((i) => i.kind + ":" + i.file));

  // Documents: pdf, docx, txt, md, csv
  for (const file of fs.readdirSync(DIR.pdf).filter((f) => DOC_EXT.includes(ext(f)) && !known.has("pdf:" + f))) {
    try {
      const text = await extractText(path.join(DIR.pdf, file));
      if (!text.trim()) { console.log("Skipped (no text found):", file); continue; }
      const title = file.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ");
      for (const c of chunk(text))
        index.push({ kind: "pdf", file, text: c, vec: await embedDocText(title + ". " + c) });
      console.log("Indexed document:", file);
    } catch (e) { console.log("Skipped", file, e.message); }
  }

  // Images
  for (const file of (ENABLE_IMAGES ? fs.readdirSync(DIR.image) : []).filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && !known.has("image:" + f))) {
    try {
      index.push({ kind: "image", file, vec: await embedImage(await RawImage.read(path.join(DIR.image, file))) });
      console.log("Indexed image:", file);
    } catch (e) { console.log("Skipped", file, e.message); }
  }

  // Videos: (a) pictures -> frames -> CLIP vectors, (b) talk -> Whisper text -> text vectors
  for (const file of (ENABLE_VIDEO ? fs.readdirSync(DIR.video) : []).filter((f) => video.VIDEO_EXT.includes(ext(f)) && !known.has("video:" + f))) {
    try {
      console.log("Processing video (this can take a few minutes):", file);
      const videoPath = path.join(DIR.video, file);
      const folder = file.replace(/[^a-zA-Z0-9.]/g, "_");
      for (const fr of await video.extractFrames(videoPath, path.join(DIR.frames, folder))) {
        const raw = await RawImage.read(path.join(DIR.frames, folder, fr.file));
        index.push({ kind: "frame", file, folder, frame: fr.file, time: fr.time, vec: await embedImage(raw) });
      }
      try {
        const audio = await video.extractAudio(videoPath);
        if (audio.length > 16000) {
          const out = await (await getWhisper())(audio, { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true });
          for (const c of video.speechChunks(out.chunks || []))
            index.push({ kind: "speech", file, time: c.time, text: c.text, vec: await embedDocText(c.text) });
        }
      } catch (e) { console.log("No speech indexed for", file, "-", e.message.split("\n")[0]); }
      index.push({ kind: "video", file }); // marker: this video is done
      save();
      console.log("Indexed video:", file);
    } catch (e) { console.log("Skipped", file, e.message); }
  }
  save();
}

// ---------- 3. LLM (Ollama) ----------
const mimeOf = (b64) => (b64.startsWith("iVBOR") ? "image/png" : b64.startsWith("UklGR") ? "image/webp" : "image/jpeg");

// Same job as the Ollama call below, but for an OpenAI-compatible cloud API (streamed, answer collected on the server)
async function askApi(prompt, images, history, maxTokens) {
  const content = images.length
    ? [{ type: "text", text: prompt }, ...images.map((b) => ({ type: "image_url", image_url: { url: `data:${mimeOf(b)};base64,${b}` } }))]
    : prompt;
  const r = await fetch(`${API_URL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model: images.length ? API_VISION_MODEL : API_TEXT_MODEL, stream: true, max_tokens: maxTokens,
      messages: [...history, { role: "user", content }],
    }),
  });
  if (!r.ok) {
    // Show the provider's own explanation (it never contains your key)
    let detail = "";
    try { const j = JSON.parse(await r.text()); detail = (Array.isArray(j) ? j[0] : j)?.error?.message || ""; } catch {}
    const hint = r.status === 429 ? " - the free limit is reached, try again in a minute"
      : [401, 403].includes(r.status) ? " - check LLM_API_KEY"
      : r.status === 404 ? " - check LLM_API_MODEL and LLM_API_URL" : "";
    throw new Error(`AI service returned ${r.status}${hint}${detail ? ": " + detail.slice(0, 200) : ""}`);
  }
  let answer = "", buf = "";
  const decoder = new TextDecoder();
  for await (const part of r.body) {
    buf += decoder.decode(part, { stream: true });
    const lines = buf.split("\n"); buf = lines.pop();
    for (const line of lines) {
      const l = line.trim();
      if (!l.startsWith("data:")) continue;
      const data = l.slice(5).trim();
      if (data === "[DONE]") continue;
      const j = JSON.parse(data);
      if (j.error) throw new Error(j.error.message || "AI service error");
      answer += j.choices?.[0]?.delta?.content ?? "";
    }
  }
  return answer;
}

async function askLLM(prompt, images = [], model = LLM_MODEL, history = [], maxTokens = 900) {
  if (useApi) return askApi(prompt, images, history, maxTokens);
  // stream: true keeps bytes flowing, so the Cloudflare tunnel never hits its ~100 s timeout (error 524)
  const r = await fetch(`${llmUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model, stream: true, keep_alive: "30m",
      options: { num_predict: maxTokens, num_ctx: 6144 }, // cap on answer length, room for chat history
      messages: [...history, { role: "user", content: prompt, images }],
    }),
  });
  if (!r.ok) {
    const tunnel = [502, 524, 530].includes(r.status) ? " - the Colab tunnel is down or too slow, restart the Colab cells" : "";
    throw new Error(`Ollama returned ${r.status}${tunnel}`);
  }
  let answer = "", buf = "";
  const decoder = new TextDecoder();
  for await (const part of r.body) {
    buf += decoder.decode(part, { stream: true });
    const lines = buf.split("\n"); buf = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      const j = JSON.parse(line);
      if (j.error) throw new Error(j.error);
      answer += j.message?.content ?? "";
    }
  }
  return answer;
}

const ragPrompt = (context, question) => `You are a helpful assistant. Answer the question using the context below. If the context does not contain the answer, say so in one short line, then give a brief answer from general knowledge and label it "From general knowledge:".

Format rules:
- Reply in Markdown with a clear, complete explanation (about 100 to 200 words), using short paragraphs or bullet points.
- If the user asks to compare things or wants a table, use a Markdown table.
- If the user asks for a diagram, flowchart or architecture, include a Mermaid diagram in a code block exactly in this style, with simple ids (A, B, C) and short plain-text labels:
\`\`\`mermaid
flowchart TD
  A[Requirements] --> B[Design]
  B --> C[Implementation]
\`\`\`

Context:
${context}

Question: ${question}`;

// ---------- Chat memory: one session = one browser page load ----------
const sessions = new Map(); // "sessionId:scope" -> { messages, last }
const MAX_MESSAGES = 8;     // remembers the last 4 questions and answers
const getHistory = (key) => sessions.get(key)?.messages ?? [];
function remember(key, question, answer) {
  const messages = [...getHistory(key), { role: "user", content: question }, { role: "assistant", content: answer.slice(0, 600) }]
    .slice(-MAX_MESSAGES);
  sessions.set(key, { messages, last: Date.now() });
  if (sessions.size > 500) for (const [k, v] of sessions) if (Date.now() - v.last > 2 * 3600e3) sessions.delete(k);
}

// "What are its disadvantages?" -> "What are the disadvantages of Docker?" so that search finds the right text
async function standalone(question, history) {
  if (!history.length) return question;
  const convo = history.map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content.slice(0, 300)}`).join("\n");
  try {
    const q = (await askLLM(
      `Conversation so far:\n${convo}\n\nFollow-up question: ${question}\n\nRewrite the follow-up question as a complete standalone question, adding any names or topics it refers to. If it already stands alone, repeat it unchanged. Reply with the question only.`,
      [], TEXT_MODEL, [], 80,
    )).trim().replace(/^["']|["']$/g, "");
    return q && q.length < 400 ? q : question;
  } catch { return question; }
}

async function answerFrom(sources, question, history = []) {
  const context = sources
    .map((s, i) => `[${i + 1}] (${s.time !== undefined ? `${s.file} at ${fmt(s.time)}` : s.file})\n${s.text}`)
    .join("\n\n");
  try { return { answer: await askLLM(ragPrompt(context, question), [], TEXT_MODEL, history) }; }
  catch (e) { return { warning: `AI model not reachable (${e.message}). Showing retrieved sources only.` }; }
}

// ---------- 4. API ----------
const app = express();
// CORS: lets the frontend (for example on Vercel) call this server from another address
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && (ORIGINS.includes("*") || ORIGINS.includes(origin))) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json());
const feature = (on) => (req, res, next) => (on ? next() : res.status(404).json({ error: "This feature is turned off on this server." }));
app.use(["/api/search-images", "/api/ask-image"], feature(ENABLE_IMAGES));
app.use(["/api/search-videos", "/api/ask-videos", "/api/ask-frame"], feature(ENABLE_VIDEO));
app.use(express.static("public"));
app.use("/images", express.static(DIR.image));
app.use("/videos", express.static(DIR.video)); // supports seeking
app.use("/frames", express.static(DIR.frames));
const wrap = (fn) => (req, res) => fn(req, res).catch((e) => res.status(500).json({ error: e.message }));

const disk = multer({
  limits: { fileSize: (ENABLE_VIDEO ? 500 : 25) * 1024 * 1024 }, // protects a small server from huge uploads
  storage: multer.diskStorage({
    destination: (req, f, cb) =>
      cb(null, f.mimetype.startsWith("image/") ? DIR.image : f.mimetype.startsWith("video/") ? DIR.video : DIR.pdf),
    filename: (req, f, cb) => cb(null, path.basename(f.originalname)),
  }),
  fileFilter: (req, f, cb) =>
    cb(null, (ENABLE_IMAGES && f.mimetype.startsWith("image/")) || (ENABLE_VIDEO && f.mimetype.startsWith("video/")) ||
      DOC_EXT.includes(ext(f.originalname))),
});
const memory = multer({ storage: multer.memoryStorage() });

const stats = () => ({
  pdfs: new Set(index.filter((i) => i.kind === "pdf").map((i) => i.file)).size,
  chunks: index.filter((i) => i.kind === "pdf").length,
  images: index.filter((i) => i.kind === "image").length,
  videos: index.filter((i) => i.kind === "video").length,
});

app.get("/api/stats", (req, res) => res.json(stats()));
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.get("/api/config", (req, res) => res.json({ images: ENABLE_IMAGES, videos: ENABLE_VIDEO }));

// Is the AI (Ollama on a Colab GPU or on this machine) reachable right now?
const llmReachable = async () => {
  if (useApi) return Boolean(API_URL && API_KEY && API_TEXT_MODEL); // configuration check only, so no free quota is used
  try { return (await fetch(`${llmUrl}/api/tags`, { signal: AbortSignal.timeout(4000) })).ok; } catch { return false; }
};
app.get("/api/llm-status", wrap(async (req, res) => {
  res.json({ connected: await llmReachable(), via: useApi ? "api" : llmUrl.includes("trycloudflare.com") ? "colab" : "local", gpu: llmGpu });
}));

// The Colab notebook calls this every minute with its fresh tunnel link, so nobody has to paste links by hand.
const same = (a, b) => crypto.timingSafeEqual(
  crypto.createHash("sha256").update(String(a)).digest(), crypto.createHash("sha256").update(String(b)).digest());
app.post("/api/admin/llm-url", (req, res) => {
  if (useApi) return res.status(400).json({ error: "Not used when LLM_PROVIDER=openai." });
  if (!ADMIN_TOKEN) return res.status(503).json({ error: "ADMIN_TOKEN is not set on the server." });
  const { url, token } = req.body || {};
  if (!same(token, ADMIN_TOKEN)) return res.status(401).json({ error: "Wrong token." });
  if (!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/?$/i.test(String(url))) return res.status(400).json({ error: "Only trycloudflare.com links are accepted." });
  llmUrl = String(url).replace(/\/$/, "");
  llmGpu = String(req.body.gpu || "").replace(/[^\w .()\-]/g, "").slice(0, 40);
  res.json({ ok: true });
});

app.post("/api/upload", disk.array("files", 200), wrap(async (req, res) => {
  await syncFolders();
  res.json(stats());
}));

// RAG: retrieve the best chunks, then let the LLM answer from them
const askRoute = (kind, emptyMsg) => wrap(async (req, res) => {
  const question = (req.body.question || "").trim();
  if (!question) return res.status(400).json({ error: "Please type a question." });
  const key = `${String(req.body.sessionId || "anon").slice(0, 64)}:${kind}`;
  const history = getHistory(key);
  const searchedFor = await standalone(question, history);
  const sources = search(kind, await embedDocText(searchedFor), 4);
  if (!sources.length) return res.json({ warning: emptyMsg, sources: [] });
  const result = await answerFrom(sources, searchedFor, history);
  if (result.answer) remember(key, question, result.answer);
  res.json({ ...result, sources, searchedFor: searchedFor !== question ? searchedFor : undefined });
});
app.post("/api/ask-docs", askRoute("pdf", "No documents are indexed yet."));
app.post("/api/ask-videos", askRoute("speech", "No spoken content is indexed yet. Upload a video that has audio."));

// Image search: by text or by another image (CLIP)
app.post("/api/search-images", memory.single("image"), wrap(async (req, res) => {
  const q = req.file
    ? await embedImage(await RawImage.fromBlob(new Blob([req.file.buffer])))
    : await embedClipText((req.body.query || "").trim());
  res.json({ results: search("image", q, 6) });
}));

// Video search: describe a scene in words, get the moments (frames) that match
app.post("/api/search-videos", wrap(async (req, res) => {
  const query = (req.body.query || "").trim();
  if (!query) return res.status(400).json({ error: "Please describe a scene." });
  const picked = [];
  for (const h of search("frame", await embedClipText(query), 40)) {
    if (picked.length >= 6) break;
    if (!picked.some((p) => p.file === h.file && Math.abs(p.time - h.time) < 15)) picked.push(h); // skip near-duplicates
  }
  res.json({ results: picked });
}));

app.post("/api/ask-image", wrap(async (req, res) => {
  const file = path.join(DIR.image, path.basename(req.body.file || ""));
  if (!fs.existsSync(file)) return res.status(404).json({ error: "Image not found." });
  const answer = await askLLM(req.body.question || "Describe this image.", [fs.readFileSync(file).toString("base64")]);
  res.json({ answer });
}));

app.post("/api/ask-frame", wrap(async (req, res) => {
  const file = path.join(DIR.frames, path.basename(req.body.folder || ""), path.basename(req.body.frame || ""));
  if (!fs.existsSync(file)) return res.status(404).json({ error: "Frame not found." });
  const answer = await askLLM(req.body.question || "Describe this image.", [fs.readFileSync(file).toString("base64")]);
  res.json({ answer });
}));

// Upload errors (file too big, etc.) come back as JSON instead of an HTML page
app.use((err, req, res, next) => res.status(400).json({ error: err.message }));

await syncFolders();
app.listen(PORT, () => console.log(`Ready: http://localhost:${PORT}`));
