from __future__ import annotations
import os, json, time, uuid, shutil
from pathlib import Path
from typing import Any
import requests
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE = Path(__file__).resolve().parent.parent
DATA = BASE / "data"
BACKUPS = DATA / "backups"
UPLOADS = DATA / "uploads"
for p in (DATA, BACKUPS, UPLOADS): p.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="InDesign News Agent V2", version="2.0.0")
app.mount("/static", StaticFiles(directory=Path(__file__).parent / "static"), name="static")

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=12000)
    language: str = "auto"
    agent: str = "chief"

class DocumentRequest(BaseModel):
    document: dict[str, Any]

AGENTS = [
    {"id":"chief","name":"Chief Editor Agent","role":"योजना, समन्वय आणि कामांचे विभाजन"},
    {"id":"research","name":"News Research Agent","role":"स्रोत शोध, तथ्य पडताळणीसाठी संदर्भ"},
    {"id":"marathi","name":"Marathi Editor","role":"मराठी भाषा, शुद्धलेखन आणि शैली"},
    {"id":"hindi","name":"Hindi Editor","role":"हिंदी भाषा आणि संपादन"},
    {"id":"english","name":"English Editor","role":"English grammar and copy editing"},
    {"id":"headline","name":"Headline Agent","role":"Headline, deck आणि captions"},
    {"id":"proof","name":"Proofreading Agent","role":"स्पेलिंग, विरामचिन्हे आणि consistency"},
    {"id":"layout","name":"Layout Architect","role":"कॉलम, hierarchy आणि page composition"},
    {"id":"photo","name":"Photo Desk Agent","role":"फोटो brief, crop आणि caption सूचना"},
    {"id":"ads","name":"Advertisement Agent","role":"जाहिरात layout आणि creative copy"},
    {"id":"print","name":"Print Production Agent","role":"bleed, margins, export checklist"},
    {"id":"indesign","name":"InDesign MCP Agent","role":"परवानगी असलेल्या MCP actions चे नियोजन"},
]

SYSTEM = """You are an editorial production assistant for a newspaper DTP system.
Reply in the user's language (Marathi, Hindi, English or Hinglish).
Do not invent news, quotes, statistics, sources or facts. Separate verified facts
from claims and suggestions. For layout requests, provide practical steps.
If asked to generate a document layout, return concise JSON only when requested.
You cannot directly control Adobe InDesign unless a configured MCP bridge is available.
"""

def llm_chat(message: str, agent: str, language: str):
    url = os.getenv("LLM_API_URL", "").strip()
    model = os.getenv("LLM_MODEL", "").strip()
    key = os.getenv("LLM_API_KEY", "").strip()
    if not url or not model:
        return {
            "mode":"local_fallback",
            "reply": f"{agent_label(agent)}: AI provider सेट केलेला नाही. LLM_API_URL आणि LLM_MODEL Render Environment मध्ये सेट करा. तुमचा आदेश: {message}",
            "agent":agent
        }
    headers = {"Content-Type":"application/json"}
    if key: headers["Authorization"] = f"Bearer {key}"
    payload = {"model":model,"messages":[
        {"role":"system","content":SYSTEM},
        {"role":"user","content":f"Agent: {agent}. Preferred language: {language}. User request: {message}"}
    ],"stream":False}
    try:
        r = requests.post(url, headers=headers, json=payload, timeout=75)
        r.raise_for_status()
        data = r.json()
        answer = (data.get("choices") or [{}])[0].get("message",{}).get("content")
        if not answer and isinstance(data.get("message"),dict):
            answer = data["message"].get("content")
        if not answer: raise ValueError("Unknown LLM response format")
        return {"mode":"llm","reply":answer,"agent":agent,"model":model}
    except Exception as e:
        return {"mode":"error","reply":f"LLM request failed: {e}","agent":agent}

def agent_label(agent):
    return next((a["name"] for a in AGENTS if a["id"]==agent), "AI Agent")

@app.get("/")
def home():
    return FileResponse(Path(__file__).parent / "static" / "index.html")

@app.get("/api/health")
def health():
    return {"status":"ok","version":"2.0.0","agents":len(AGENTS),
            "llm_configured":bool(os.getenv("LLM_API_URL") and os.getenv("LLM_MODEL")),
            "indesign_mcp_configured":bool(os.getenv("INDESIGN_MCP_URL"))}

@app.get("/api/agents")
def agents(): return {"agents":AGENTS}

@app.post("/api/chat")
def chat(req: ChatRequest): return llm_chat(req.message, req.agent, req.language)

@app.post("/api/research")
def research(req: ChatRequest):
    # RSS discovery is intentionally transparent: source links are returned for human review.
    from urllib.parse import quote
    q = quote(req.message)
    feeds = [
        ("Google News RSS", f"https://news.google.com/rss/search?q={q}&hl=mr&gl=IN&ceid=IN:mr"),
        ("Bing News RSS", f"https://www.bing.com/news/search?q={q}&format=rss"),
    ]
    items=[]
    for source,url in feeds:
        try:
            r=requests.get(url,timeout=12,headers={"User-Agent":"NewsAgentV2/2.0"})
            r.raise_for_status()
            import xml.etree.ElementTree as ET
            root=ET.fromstring(r.content)
            for node in root.findall(".//item")[:8]:
                items.append({"source":source,"title":node.findtext("title",""),
                              "url":node.findtext("link",""),"published":node.findtext("pubDate",""),
                              "summary":node.findtext("description","")})
        except Exception as e:
            items.append({"source":source,"error":str(e)})
    return {"query":req.message,"items":items,
            "notice":"हे शोध परिणाम आहेत; बातमी प्रकाशित करण्यापूर्वी मूळ स्रोत आणि तथ्ये स्वतंत्रपणे पडताळा."}

@app.post("/api/upload")
async def upload(file: UploadFile = File(...)):
    suffix=Path(file.filename or "upload.bin").suffix.lower()
    if suffix not in {".png",".jpg",".jpeg",".webp",".gif"}:
        raise HTTPException(400,"Only image uploads are supported.")
    if file.content_type and not file.content_type.startswith("image/"):
        raise HTTPException(400,"Uploaded file is not an image.")
    name=f"{uuid.uuid4().hex}{suffix}"
    dest=UPLOADS/name
    size=0
    with dest.open("wb") as out:
        while chunk:=await file.read(1024*1024):
            size+=len(chunk)
            if size>12*1024*1024:
                dest.unlink(missing_ok=True); raise HTTPException(413,"Image limit is 12 MB.")
            out.write(chunk)
    return {"url":f"/uploads/{name}","filename":file.filename,"size":size}

@app.post("/api/documents/save")
def save_document(req: DocumentRequest):
    doc=req.document
    if not isinstance(doc,dict) or "pages" not in doc: raise HTTPException(400,"Invalid document")
    name="document.json"
    dest=DATA/name
    if dest.exists():
        stamp=time.strftime("%Y%m%d-%H%M%S")
        shutil.copy2(dest,BACKUPS/f"document-{stamp}.json")
    dest.write_text(json.dumps(doc,ensure_ascii=False,indent=2),encoding="utf-8")
    return {"saved":True,"backup_count":len(list(BACKUPS.glob("document-*.json")))}

@app.get("/api/documents/load")
def load_document():
    p=DATA/"document.json"
    if not p.exists(): return {"pages":[{"name":"Page 1","width":794,"height":1123,"elements":[]}]}
    return json.loads(p.read_text(encoding="utf-8"))

@app.get("/uploads/{filename}")
def uploaded_file(filename: str):
    p=(UPLOADS/filename).resolve()
    if UPLOADS.resolve() not in p.parents or not p.exists(): raise HTTPException(404)
    return FileResponse(p)

@app.post("/api/indesign/{tool_name}")
def indesign_tool(tool_name: str, args: dict[str,Any]):
    base=os.getenv("INDESIGN_MCP_URL","").rstrip("/")
    if not base: raise HTTPException(503,"INDESIGN_MCP_URL is not configured.")
    if tool_name not in {"create_text_frame","edit_text_frame","apply_paragraph_style","render","save_document"}:
        raise HTTPException(400,"Tool is not allowlisted.")
    route=os.getenv("INDESIGN_MCP_TOOL_ROUTE","/tools/{tool_name}").format(tool_name=tool_name)
    try:
        r=requests.post(base+route,json=args,timeout=30); r.raise_for_status()
        try: result=r.json()
        except ValueError: result={"text":r.text}
        return {"status":"ok","data":result}
    except Exception as e: raise HTTPException(502,str(e))

app.mount("/uploads", StaticFiles(directory=UPLOADS), name="uploads")
