const svgNS="http://www.w3.org/2000/svg";
const $=id=>document.getElementById(id);
let doc={pages:[{name:"Page 1",width:794,height:1123,elements:[]}]},pageIndex=0,selected=null,tool="select",showGuides=false;
let undoStack=[],redoStack=[],drag=null;
const pageEl=$("page");
function current(){return doc.pages[pageIndex]}
function snapshot(){undoStack.push(JSON.stringify(doc));if(undoStack.length>80)undoStack.shift();redoStack=[]}
function restore(s){doc=JSON.parse(s);selected=null;render()}
function undo(){if(!undoStack.length)return;redoStack.push(JSON.stringify(doc));restore(undoStack.pop())}
function redo(){if(!redoStack.length)return;undoStack.push(JSON.stringify(doc));restore(redoStack.pop())}
function uid(){return "el_"+Math.random().toString(36).slice(2,10)}
function el(tag,attrs={}){const n=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));return n}
function addElement(type,props={}){snapshot();const e={id:uid(),type,x:80,y:100,w:type==="text"?300:150,h:type==="text"?70:100,text:type==="text"?"नवीन मथळा": "",fontSize:32,fontFamily:"Noto Sans Devanagari, Arial",color:"#111111",fill:type==="text"?"none":"#ffffff",stroke:"#222222",strokeWidth:type==="text"?0:1,visible:true,...props};current().elements.push(e);selected=e.id;render()}
function getSelected(){return current().elements.find(e=>e.id===selected)}
function render(){
 pageEl.setAttribute("viewBox",`0 0 ${current().width} ${current().height}`);pageEl.innerHTML="";
 pageEl.append(el("rect",{x:0,y:0,width:current().width,height:current().height,fill:"#fff"}));
 if(showGuides){let n=Math.max(1,Number($("columns").value)||4),g=Number($("gutter").value)||0,usable=current().width-80, col=(usable-(n-1)*g)/n;for(let i=0;i<n;i++)pageEl.append(el("rect",{x:40+i*(col+g),y:35,width:col,height:current().height-70,fill:"none",stroke:"#8bb8df","stroke-dasharray":"5 5","pointer-events":"none"}))}
 current().elements.forEach(e=>{if(e.visible===false)return;let group=el("g",{transform:`translate(${e.x} ${e.y})`, "data-id":e.id, class:e.id===selected?"selected":""});let shape;
 if(e.type==="text"){shape=el("text",{x:0,y:Math.max(e.fontSize,e.h*.65),fill:e.color,"font-size":e.fontSize,"font-family":e.fontFamily,"font-weight":e.bold?"bold":"normal"});(e.text||"").split("\n").forEach((line,i)=>{let t=el("tspan",{x:0,dy:i===0?0:e.fontSize*1.2});t.textContent=line;shape.append(t)})}
 else if(e.type==="rect")shape=el("rect",{x:0,y:0,width:e.w,height:e.h,fill:e.fill,stroke:e.stroke,"stroke-width":e.strokeWidth});
 else if(e.type==="ellipse")shape=el("ellipse",{cx:e.w/2,cy:e.h/2,rx:e.w/2,ry:e.h/2,fill:e.fill,stroke:e.stroke,"stroke-width":e.strokeWidth});
 else if(e.type==="line")shape=el("line",{x1:0,y1:0,x2:e.w,y2:e.h,stroke:e.stroke,"stroke-width":Math.max(1,e.strokeWidth)});
 else if(e.type==="image"){shape=el("image",{href:e.src,x:0,y:0,width:e.w,height:e.h,preserveAspectRatio:"xMidYMid meet"})}
 if(shape){group.append(shape);pageEl.append(group)}
 });
 renderLayers();renderProps();renderTabs();
}
function renderLayers(){const box=$("layers");box.innerHTML="";[...current().elements].reverse().forEach(e=>{let d=document.createElement("div");d.className="layer"+(e.id===selected?" selected":"")+(e.visible===false?" hidden":"");d.textContent=(e.type==="text"?(e.text||"Text").slice(0,24):e.type)+" ";let vis=document.createElement("button");vis.textContent=e.visible===false?"Show":"Hide";vis.onclick=ev=>{ev.stopPropagation();snapshot();e.visible=e.visible===false?true:false;render()};d.append(vis);d.onclick=()=>{selected=e.id;render()};box.append(d)})}
function renderProps(){let e=getSelected();$("emptyProps").hidden=!!e;$("props").hidden=!e;if(!e)return;$("propText").value=e.text||"";$("propSize").value=e.fontSize||24;$("propFont").value=e.fontFamily||"Arial";$("propColor").value=e.color||"#111111";$("propFill").value=(e.fill&&e.fill!=="none")?e.fill:"#ffffff";$("propStroke").value=e.strokeWidth||0;$("propX").value=e.x;$("propY").value=e.y;$("propW").value=e.w;$("propH").value=e.h}
function renderTabs(){$("pageTabs").innerHTML="";doc.pages.forEach((p,i)=>{let b=document.createElement("button");b.textContent=p.name;b.className=i===pageIndex?"active":"";b.onclick=()=>{pageIndex=i;selected=null;render()};$("pageTabs").append(b)})}
function pointerPoint(evt){let p=pageEl.createSVGPoint();p.x=evt.clientX;p.y=evt.clientY;return p.matrixTransform(pageEl.getScreenCTM().inverse())}
pageEl.addEventListener("pointerdown",e=>{let g=e.target.closest("[data-id]");if(tool==="select"&&g){selected=g.dataset.id;let obj=getSelected(),p=pointerPoint(e);drag={id:obj.id,dx:p.x-obj.x,dy:p.y-obj.y};snapshot();pageEl.setPointerCapture(e.pointerId);render();return}if(e.target===pageEl&&tool!=="select"){let p=pointerPoint(e);if(tool==="text")addElement("text",{x:p.x,y:p.y});else addElement(tool,{x:p.x,y:p.y,w:150,h:100});}});
pageEl.addEventListener("pointermove",e=>{if(!drag)return;let p=pointerPoint(e),obj=getSelected();if(obj){obj.x=Math.round(p.x-drag.dx);obj.y=Math.round(p.y-drag.dy);render()}});
pageEl.addEventListener("pointerup",()=>{drag=null});
pageEl.addEventListener("dblclick",e=>{let g=e.target.closest("[data-id]");if(!g)return;let obj=current().elements.find(x=>x.id===g.dataset.id);if(obj?.type==="text"){let value=prompt("मजकूर संपादित करा",obj.text);if(value!==null){snapshot();obj.text=value;render()}}});
document.querySelectorAll(".tool").forEach(b=>b.onclick=()=>{tool=b.dataset.tool;document.querySelectorAll(".tool").forEach(x=>x.classList.toggle("active",x===b))});
$("applyProps").onclick=()=>{let e=getSelected();if(!e)return;snapshot();Object.assign(e,{text:$("propText").value,fontSize:+$("propSize").value,fontFamily:$("propFont").value,color:$("propColor").value,fill:e.type==="text"?"none":$("propFill").value,strokeWidth:+$("propStroke").value,x:+$("propX").value,y:+$("propY").value,w:+$("propW").value,h:+$("propH").value});render()};
$("undoBtn").onclick=undo;$("redoBtn").onclick=redo;
$("deleteBtn").onclick=()=>{if(!selected)return;snapshot();current().elements=current().elements.filter(e=>e.id!==selected);selected=null;render()};
$("duplicateBtn").onclick=()=>{let e=getSelected();if(e){snapshot();let c={...e,id:uid(),x:e.x+20,y:e.y+20};current().elements.push(c);selected=c.id;render()}};
$("addPageBtn").onclick=()=>{snapshot();doc.pages.push({name:`Page ${doc.pages.length+1}`,width:794,height:1123,elements:[]});pageIndex=doc.pages.length-1;selected=null;render()};
$("guidesBtn").onclick=()=>{showGuides=!showGuides;render()};
$("imageInput").onchange=async ev=>{let f=ev.target.files[0];if(!f)return;let fd=new FormData();fd.append("file",f);try{let r=await fetch("/api/upload",{method:"POST",body:fd});let d=await r.json();if(!r.ok)throw Error(d.detail||"Upload failed");addElement("image",{src:d.url,w:260,h:180})}catch(e){alert(e.message)}ev.target.value=""};
$("saveBtn").onclick=saveDoc;
async function saveDoc(){try{let r=await fetch("/api/documents/save",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({document:doc})});let d=await r.json();if(!r.ok)throw Error(d.detail||"Save failed");$("saveStatus").textContent="Saved · backups "+d.backup_count}catch(e){$("saveStatus").textContent=e.message}}
async function loadDoc(){try{let r=await fetch("/api/documents/load");if(r.ok){let d=await r.json();if(d.pages?.length)doc=d}}catch(e){}render()}
$("askAi").onclick=async()=>{let msg=$("aiPrompt").value.trim();if(!msg)return;$("aiOutput").textContent="AI विचार करत आहे...";try{let r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:msg,agent:$("agentSelect").value,language:$("language").value})});let d=await r.json();$("aiOutput").textContent=d.reply||JSON.stringify(d)}catch(e){$("aiOutput").textContent=e.message}};
$("researchBtn").onclick=async()=>{let msg=$("aiPrompt").value.trim();if(!msg)return;$("aiOutput").textContent="News sources शोधत आहे...";try{let r=await fetch("/api/research",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:msg})});let d=await r.json();$("aiOutput").textContent=(d.items||[]).map(x=>x.error?`${x.source}: ${x.error}`:`${x.title}\n${x.url}\n${x.published}`).join("\n\n")+"\n\n"+d.notice}catch(e){$("aiOutput").textContent=e.message}};
async function loadAgents(){let r=await fetch("/api/agents"),d=await r.json();d.agents.forEach(a=>{let o=document.createElement("option");o.value=a.id;o.textContent=a.name;$("agentSelect").append(o)})}
function exportPng(){let clone=pageEl.cloneNode(true),xml=new XMLSerializer().serializeToString(clone),blob=new Blob([xml],{type:"image/svg+xml"}),url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{let c=document.createElement("canvas");c.width=current().width*2;c.height=current().height*2;c.getContext("2d").scale(2,2);c.getContext("2d").drawImage(img,0,0);c.toBlob(b=>{let a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=`newspaper-page-${pageIndex+1}.png`;a.click();URL.revokeObjectURL(url)}, "image/png")};img.src=url}
function printPage(){let w=window.open("","_blank");if(!w){alert("Pop-up allow करा.");return}let svg=new XMLSerializer().serializeToString(pageEl);w.document.write(`<html><head><title>Newspaper</title><style>@page{size:A4;margin:0}body{margin:0}svg{width:210mm;height:297mm}</style></head><body>${svg}<script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close()}
$("printBtn").onclick=printPage;$("exportPdf").onclick=printPage;
$("pageSize").onchange=()=>{snapshot();if($("pageSize").value==="tabloid"){current().width=1224;current().height=1584}else{current().width=794;current().height=1123}render()};
$("columns").onchange=render;$("gutter").onchange=render;
loadAgents();loadDoc();
