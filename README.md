# InDesign News Agent V2

Advanced newspaper DTP editor with a FastAPI backend, browser-based multi-page layout workspace, role-based newsroom agents, RSS research, optional OpenAI-compatible/Ollama LLM integration, JSON document storage, print/PDF and PNG export, and an Electron desktop wrapper.

## Source archive
The complete application source is provided in `indesign_news_agent_v2.zip`. Extract it to use the project.

## Run locally
```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
pip install -r indesign_news_agent_v2/requirements.txt
uvicorn indesign_news_agent_v2.app.main:app --reload
```

See the archive's `README.md` for configuration and limitations. For offline AI, run a local Ollama server and configure the app to use its OpenAI-compatible endpoint. Cloud news feeds and cloud LLMs require internet access.