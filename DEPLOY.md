# Deploy guide: Render (server) + Vercel (page) + Colab (GPU)

```
Visitor -> page (Vercel or Render) -> Render server -> asks the AI -> Colab GPU (Ollama)
                                          ^                               |
                                          +---- every minute: "my link is ..." (the notebook registers itself)
```
The Colab notebook sends its fresh link to the server by itself, so nobody pastes links by hand.
The only manual step is the owner clicking Runtime > Run all in Colab before a demo.

## 1. Render (server), Environment Variables
| Name | Value |
|---|---|
| ADMIN_TOKEN | a long random secret (PowerShell: `-join ((48..57)+(97..122) \| Get-Random -Count 32 \| % {[char]$_})`) |
| ENABLE_VIDEO | false |
| ENABLE_IMAGES | false (turn on later if the server has enough memory) |
| ALLOWED_ORIGIN | your Vercel address, no slash at the end (only if you use Vercel) |

Delete these if they exist: `LLM_PROVIDER`, `LLM_API_URL`, `LLM_API_KEY`, `LLM_API_MODEL`, `OLLAMA_URL`.
Build Command `npm install`, Start Command `npm start`, Health Check Path `/api/health`.

## 2. Link to the notebook
In `public/config.js` set `COLAB_URL` to the notebook address and push to GitHub:
`https://colab.research.google.com/github/YOUR_USER/YOUR_REPO/blob/main/colab/rag-gpu.ipynb`

## 3. Start the GPU (every time before a demo)
1. Open the notebook link. Check Runtime > Change runtime type > T4 GPU.
2. Cell 1: write your Render address in `BACKEND_URL`.
3. Once: in Colab (key icon on the left) add a Secret named `ADMIN_TOKEN`, same value as on Render, and switch on "Notebook access".
4. Runtime > Run all. The last cell prints `connected` every minute. Keep the tab open.
5. The app sidebar shows `AI: Colab GPU (Tesla T4) connected` within a minute.

Check: in a new Colab cell run `!ollama ps`. The PROCESSOR column should say `100% GPU`.

## 4. Vercel (optional second address for the page)
Root Directory `public`, Framework Preset Other, then redeploy. Without Vercel, the Render address already serves the whole app.

## Problems
| What you see | Cause and fix |
|---|---|
| "AI is resting" | Colab is not running, the Colab output says `401` (wrong ADMIN_TOKEN), or Render is waking up (wait a minute). |
| Answers stop after a while | Colab stopped (free sessions end). Run all again. |
| Page opens but nothing loads | Render sleeps on free hosting. Wait about a minute. |
| CORS error in the browser | `ALLOWED_ORIGIN` must match the Vercel address exactly. |
| Image questions fail | The image model is not downloaded. Tick `WITH_IMAGES` in the notebook, and set `ENABLE_IMAGES=true` on Render. |

## Honest limits (free Colab)
- A free Colab GPU is a temporary computer: it stops when the tab closes or after a few hours, and the owner must start it.
- While the notebook runs it pings the server every minute, which also keeps the free Render server awake.
- Anyone with the site address can use the GPU while it runs. Keep ADMIN_TOKEN secret.
- Live uploads disappear when Render restarts. The 100 sample PDFs stay (they are in Git).
- The server also supports a cloud AI API (`LLM_PROVIDER=openai`). It is switched off in this setup.
