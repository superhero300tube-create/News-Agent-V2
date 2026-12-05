# InDesign News Agent V2 — Advanced Newspaper DTP

मराठी / हिंदी / English साठी Newspaper layout editor + AI newsroom starter.

## Features
- Browser-based DTP editor: select/move, text, rectangle, ellipse, line, image upload.
- Multi-page document, layers list, hide/show layers, properties panel.
- Undo/redo, duplicate/delete, column guides.
- PNG export and browser Print / Save as PDF.
- AI newsroom with 12 role-based agents.
- Optional OpenAI-compatible or Ollama-compatible chat endpoint.
- RSS news discovery (Google News and Bing News RSS); sources are links for human verification.
- JSON document save with timestamped backups.
- Optional allowlisted InDesign MCP HTTP bridge.
- FastAPI backend and Render Blueprint.
- Optional Electron desktop wrapper.

## Run on Windows
1. Install Python 3.11+.
2. Open Command Prompt in this project folder.
3. Create environment and install dependencies:

```bat
py -3.11 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

4. Start server:

```bat
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

5. Open http://127.0.0.1:8000

## Configure AI (optional)
Set environment variables before starting the server. Example for Ollama:

```bat
set LLM_API_URL=http://127.0.0.1:11434/api/chat
set LLM_MODEL=qwen2.5:7b
set LLM_API_KEY=
```

For a hosted OpenAI-compatible provider, use its chat-completions endpoint, model name and API key. Never commit API keys to GitHub. Free-tier limits and availability depend on provider.

## InDesign MCP integration
The app includes a guarded HTTP adapter at `/api/indesign/{tool_name}`. Configure:
- `INDESIGN_MCP_URL`
- optionally `INDESIGN_MCP_TOOL_ROUTE` (default `/tools/{tool_name}`)

This is a generic bridge, NOT a universal MCP protocol client. Your InDesign UXP/MCP server must expose the matching HTTP route and arguments. Test against a disposable document and adapt the payload mapping before real production use. Only a small allowlist is enabled.

## Render deployment
1. Push this folder to a GitHub repository.
2. In Render choose **New + → Blueprint** and select the repository.
3. Render reads `render.yaml`. Set `LLM_API_URL`, `LLM_MODEL`, and optional `LLM_API_KEY` in Environment.
4. Deploy. Check `/api/health`.

Important: Render free instances may sleep and their local filesystem is ephemeral. For durable documents/backups use a persistent disk or external object storage/database. The included local JSON save is suitable for local testing, not production persistence on ephemeral hosting.

## Desktop wrapper (optional)
```bat
cd desktop
npm install
npm start
```
The Electron wrapper expects Python dependencies installed in the parent project and starts the local FastAPI server. For distribution, package the Python backend separately.

## Export / print limitations
- PNG export is implemented for the current page.
- PDF export uses the browser print dialog; choose Save as PDF.
- CMYK, ICC profiles, PDF/X, crop marks and professional bleed output are not fully implemented. The bleed field is a planning control only. Use Adobe InDesign or a professional prepress tool for final CMYK/PDF-X production.
- This project does not include Adobe software or proprietary CorelDRAW/InDesign features.

## Security
- Keep the server on localhost unless authentication and HTTPS are configured.
- Do not expose the generic MCP bridge publicly without authentication.
- Uploaded images are limited to 12 MB and raster formats.
- Review and fact-check all AI-generated editorial content before publication.
