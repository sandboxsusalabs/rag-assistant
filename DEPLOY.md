# Deploy guide: Vercel (page) + Render (server) + Colab (GPU)

```
Browser -> Vercel (index.html)
              |  API calls
              v
          Render (server.js: search, documents)  <---- every minute ---- Colab notebook (GPU + Ollama)
              |  asks the AI                                              registers its link by itself
              +-------------------------------------------------------->
```

## 0. Choose how the AI answers (do this first)
**Recommended: cloud AI.** It is always on, so visitors never have to start anything.
1. Create a free API key in Google AI Studio (aistudio.google.com).
2. Put these in the Render environment variables (and in `.env` for local tests, see `.env.example`):

| Name | Value |
|---|---|
| LLM_PROVIDER | openai |
| LLM_API_URL | https://generativelanguage.googleapis.com/v1beta/openai |
| LLM_API_KEY | your key |
| LLM_API_MODEL | `gemini-3.5-flash-lite` (Google's recommended replacement for the deprecated `gemini-2.5-flash`; names change, see below) |

If you get `404`, the model name is wrong or retired. List what your key can use (the key is not printed):
```powershell
(Invoke-RestMethod -Uri "https://generativelanguage.googleapis.com/v1beta/openai/models" -Headers @{Authorization="Bearer $env:LLM_API_KEY"}).data.id
```

Free-tier caveats: the free tier has daily and per-minute limits, and Google may use free-tier prompts to improve its products. Do not upload private documents while on the free tier.
The same settings work for other OpenAI-compatible services (Groq, OpenRouter, a GPU you host yourself).

Colab (step 6) is only the owner's backup when you want your own models. Visitors never see its button.

## 1. Prepare the search index (documents only), on your laptop
```powershell
Remove-Item data\index.json
$env:ENABLE_VIDEO="false"; $env:ENABLE_IMAGES="false"
npm start          # wait for "Ready", then press Ctrl+C
Remove-Item Env:ENABLE_VIDEO; Remove-Item Env:ENABLE_IMAGES
```
This builds `data/index.json` for the 100 sample PDFs, so the server does not have to do it on every start.

## 2. Put the project on GitHub
```powershell
git init
git add .
git commit -m "RAG assistant"
git branch -M main
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git push -u origin main
```
Create the empty repo on github.com first. A public repo is the easiest (the "Open in Colab" link works without login).

## 3. Render (server)
New > Web Service > pick the repo.
- Runtime: Node, Build Command: `npm install`, Start Command: `npm start`, Instance: Free
- Health Check Path: `/api/health`
- Environment variables:

| Name | Value |
|---|---|
| ENABLE_VIDEO | false |
| ENABLE_IMAGES | true  (set false if Render says "out of memory") |
| ADMIN_TOKEN | a long random secret, for example the output of `-join ((48..57)+(97..122) \| Get-Random -Count 32 \| % {[char]$_})` |
| ALLOWED_ORIGIN | your Vercel address (add it in step 5) |

Copy the Render address, for example `https://rag-assistant.onrender.com`.

## 4. Vercel (page)
First edit `public/config.js`:
```js
API_BASE: "https://rag-assistant.onrender.com",
COLAB_URL: "https://colab.research.google.com/github/YOUR_USER/YOUR_REPO/blob/main/colab/rag-gpu.ipynb",
```
Commit and push. Then Vercel: Add New > Project > import the repo > **Root Directory: `public`** > Framework Preset: Other > Deploy.

## 5. Allow the page to talk to the server
On Render set `ALLOWED_ORIGIN` to the Vercel address (no slash at the end), for example `https://my-rag.vercel.app`. Render restarts.

## 6. Optional, owner only: Colab GPU instead of cloud AI (every time before a demo)
Open the site once with `?admin=1` at the end of the address to show the Start GPU button (`?admin=0` hides it).

1. Open the Colab notebook (the "Start GPU" button in the app opens it).
2. Once: in cell 1 write your Render address in `BACKEND_URL`. Add a Colab Secret named `ADMIN_TOKEN` (same value as on Render) and switch on "Notebook access".
3. Runtime > Run all. Wait 10 to 15 minutes the first time.
4. The last cell prints `connected` every minute. The app shows a green "AI is connected".

## Problems
| What you see | Cause and fix |
|---|---|
| "AI is offline" | Colab is not running, or the Colab output says `401` (wrong ADMIN_TOKEN), or Render is still waking up. |
| Page opens but nothing loads | Render sleeps on free hosting. Wait about a minute. |
| Browser console shows a CORS error | `ALLOWED_ORIGIN` on Render does not match the Vercel address exactly. |
| Render "out of memory" | Set `ENABLE_IMAGES=false`. Optionally `MODEL_DTYPE=q8` (then rebuild the index in step 1 with the same setting). |

## Free hosting limits
- Files uploaded on the live site disappear when Render restarts. The sample PDFs stay (they are in Git).
- The Colab GPU stops when the tab closes or after a few hours. Start it again from step 6.
- Anyone with the link can use your GPU while it runs. Do not share the ADMIN_TOKEN.
- The video feature works locally only (`ENABLE_VIDEO` is true by default).
