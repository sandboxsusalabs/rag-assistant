# RAG Assistant (Node.js)

PDF question answering + image search, all in one small Express app.

## Run
    npm install
    ollama pull llava        # AI model (Ollama must be running)
    npm start                # open http://localhost:3000

First start downloads the embedding models (~150 MB) and indexes the 100 sample PDFs in data/pdfs.
Copy your own pictures into data/images (or use the Images tab) and restart / upload.
Regenerate sample PDFs with: npm run sample

## Settings (environment variables)
PORT, OLLAMA_URL (default http://localhost:11434), LLM_MODEL (default llava)

## How it works
PDF -> text -> chunks -> MiniLM vectors (384 numbers) -> data/index.json
Question -> vector -> top 4 closest chunks -> LLM answers using only those chunks
Image -> CLIP vector (512 numbers). A text query uses the CLIP text encoder, same vector space.
