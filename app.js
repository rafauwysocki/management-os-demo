"use strict";
async function startRKF(){
const C=window.MOS_CONFIG,{iso,stamp}=window.MOS_UTIL,$=id=>document.getElementById(id);
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const cap=(n,min=0,max=100)=>Math.max(min,Math.min(max,Number(n)||0));
const num=v=>v===""||v===null||v===undefined?null:Number.isFinite(Number(v))?Number(v):null;
const fmtNum=(n,d=0)=>n===null||n===undefined||!Number.isFinite(Number(n))?"—":new Intl.NumberFormat(locale(),{maximumFractionDigits:d}).format(n);
const money=n=>n===null||n===undefined?"—":fmtNum(n)+(S?.language==="en"?" PLN":" zł");
const fmtDate=d=>d?new Date(d.length===10?d+"T12:00:00":d).toLocaleDateString(locale(),{day:"2-digit",month:"short",year:"numeric"}):"—";
const shortDate=d=>d?new Date(d+"T12:00:00").toLocaleDateString(locale(),{day:"2-digit",month:"short"}):"—";
const parseDay=d=>Date.parse(String(d).slice(0,10)+"T00:00:00Z");
const days=(a,b)=>Math.max(0,Math.floor((parseDay(b)-parseDay(a))/86400000));
const elapsed=(a,b)=>Math.max(0,(new Date(b)-new Date(a))/86400000);
const now=()=>new Date().toISOString();
const parked=x=>x?.status==="parked";
const active=x=>!["done","rejected","parked"].includes(x.status);
const status=x=>C.statuses[x.status]||["Nieznany","gray"];
const pill=(t,col="gray")=>'<span class="pill '+esc(col)+'">'+esc(t)+'</span>';
const st=x=>pill(...status(x));
const pp=n=>'<div class="progress"><span style="width:'+cap(n)+'%"></span></div>';
const opt=(values,selected)=>values.map(v=>{let [a,b]=Array.isArray(v)?v:[v,v];return '<option value="'+esc(a)+'" '+(String(a)===String(selected)?"selected":"")+'>'+esc(b)+'</option>';}).join("");
const btn=(label,action,attrs="",kind="secondary")=>'<button class="btn '+kind+'" data-action="'+action+'" '+attrs+'>'+esc(label)+'</button>';
const attr=(key,value)=>'data-'+key+'="'+esc(value)+'"';
const route=(key)=>'data-route="'+esc(key)+'"';
const card=(title,body,more="")=>'<section class="card"><div class="panelhead"><h2>'+esc(title)+'</h2>'+more+'</div>'+body+'</section>';
const empty=(msg="Brak pozycji")=>'<div class="empty">'+esc(msg)+'</div>';
const tags=x=>(x.labels||[]).map(t=>'<span class="tag">'+esc(t)+'</span>').join("");
const labelOf=x=>C.kinds[x.kind]||"Temat";
const dueText=x=>x.due?'<span class="'+(active(x)&&x.due<iso()?"duedanger":"")+'">'+esc(shortDate(x.due))+'</span>':"—";
const people=await fetch("./organization.json?v=101").then(r=>{if(!r.ok)throw Error("profiles");return r.json()});
C.key="rkf-mgmt-os.v1.0.1";C.version="1.0.5";C.statuses.parked=["Parking","gray"];C.teams=[...new Set(people.map(p=>p.team))];
let S,storageOk=true,ganttPrintCleanup=null;
const person=id=>people.find(p=>p.id===String(id));
const me=()=>person(S.profile)||people[0];
const blockHolder=x=>x.escalatedTo||x.owner;
const holdsBlock=x=>x.status==="blocked"&&blockHolder(x)===me().id;
const nameOf=id=>person(id)?.name||"—";
const members=team=>people.filter(p=>p.team===team);
const optionsFor=team=>members(team).map(p=>[p.id,p.name+" · "+p.title]);
const mine=x=>x.owner===me().id||x.escalatedTo===me().id||(x.status==="review"&&x.author===me().id);
const avatar=p=>'<span class="portrait tone'+(C.teams.indexOf(p.team)%7)+'" aria-hidden="true">'+p.name.split(" ").map(w=>w[0]).join("")+'</span>';
function switcher(){
 const p=me();
 return '<button class="who" data-action="people" aria-label="Zmień profil: '+esc(p.name)+'">'+avatar(p)+'<span>'+esc(p.name)+'<small>'+esc(p.team+" · "+p.title)+'</small></span>⌄</button>';
}
function directory(){
 const p=me();
 const groups=C.teams.map(t=>'<section class="orgGroup"><h3>'+esc(t)+'</h3><div class="orgGrid">'+members(t).map(u=>'<button class="staff '+(u===p?'chosen':'')+'" data-action="choose" data-id="'+u.id+'">'+avatar(u)+'<span><b>'+esc(u.name)+'</b><small>'+esc(u.title)+'</small><small>'+esc(u.location+" · "+u.skill)+'</small></span></button>').join("")+'</div></section>').join("");
 modal("Zmień profil demo",'<p class="small">Wybierz osobę, aby otworzyć jej My Day. Wszyscy korzystają z tych samych danych w tej przeglądarce.</p><input class="control" style="width:100%" type="search" id="staffSearch" placeholder="Szukaj osoby, zespołu lub kompetencji" aria-label="Szukaj profilu">'+groups+'<p id="noMatch" hidden>Brak pasujących osób.</p>',p.id==="1"?btn("Przywróć dane demo","resetAsk","","outline"):"");
 $("modal").scrollTop=0;$("staffSearch")?.focus();
}
function personCard(){
 const p=me();
 return '<div class="card personCard">'+avatar(p)+'<div><h2>'+esc(p.name)+'</h2><div class="small">'+esc([p.team,p.title,p.location].join(" · "))+'</div><div class="fine">'+esc(p.skill+" · "+p.contact)+(p.manager?" · Przełożony: "+esc(nameOf(p.manager)):"")+'</div></div>'+btn("Zmień profil","people","","outline small")+'</div>';
}
function buildDemo(){
 const db=MOS_SEED();db.profile="1";db.revision=C.version;
 db.goals.forEach(g=>{if(g.team==="PMSO (demo)")g.team="PMSO"});
 const assign=(x,owner,author)=>{
  x.owner=String(owner);x.author=String(author);x.team=person(owner).team;x.source=person(author).team;
  x.events.forEach((e,i)=>e.actor=i?x.owner:x.author);
 };
 db.items.forEach((x,i)=>assign(x,[4,3,1,6,25,2,2,4,1,27,3,7][i], [1,1,3,1,2,1,1,3,3,6,4,1][i]));
 const topics=[
 ["Uzgodnić plan odbiorów","Zweryfikować termin przeglądu","Przygotować rejestr odchyleń"],
 ["Zatwierdzić budżet zmian","Ustalić priorytet dostawy","Przydzielić dodatkowe zasoby"],
 ["Wydać dokumentację montażową","Sprawdzić listę materiałową","Zamknąć uwagi do rysunków"],
 ["Potwierdzić dostawę zaworów","Uzyskać ofertę na badania","Uzgodnić termin odbioru u dostawcy"],
 ["Przygotować stanowisko prób","Zwolnić serię do montażu","Zaplanować kontrolę szczelności"],
 ["Zarezerwować transport","Zweryfikować dokumenty wysyłki","Potwierdzić wymiary skrzyń"],
 ["Odświeżyć zestaw danych","Nadać dostęp do raportu","Wyjaśnić błąd importu"]];
 const projects=["Delta","Orion","Vega","Atlas","Luna","Port","Echo","Sfera","Nord","Fala","Zenit","Astra","Helios","Koral","Jantar","Terra","Nurt","Bursztyn","Nova","Lotos","Bryza","Sigma","Foton"];
 for(let i=0;i<138;i++){
  const p=people[i%27],group=C.teams.indexOf(p.team),a=people[(i+11)%27],batch=Math.floor(i/27);
  const state=i<27?(group===1?"accepted":"new"):i<54?["in_progress","blocked","review","accepted","in_progress","in_progress","accepted"][i%7]:i%13===0?"rejected":"done";
  const kind=group===1?"decision":i<27||i%3===0?"request":"task",id=({request:"R",decision:"D",task:"T"})[kind]+"-"+(113+i);
  const age=i<27?2+i%4:i<54?9+i%9:21+Math.floor((i-54)*69/84),title=topics[group][(batch+Number(p.id))%3]+" · "+projects[Math.floor(i/6)]+" / "+(1+i%6);
  const x={...db.items[0],id,title,kind,status:state,role:group===1?"Decydent":p.manager==="6"?"Menedżer":"Ekspert",category:group===1?"Decyzja":["Dokumentacja","Weryfikacja","Analiza","Wsparcie"][i%4],labels:[["Dane","Ryzyko","Współpraca"][i%3]],description:"Projekt "+projects[Math.floor(i/6)]+". "+a.name+" prosi o potwierdzenie wyniku i wskazanie ewentualnych odchyleń.",priority:i%5?"Normalny":"Wysoki",goalId:"",weight:0,depends:[],start:iso(-age),due:iso(i<27?i%6:i<54?i%10-5:10-age),createdAt:stamp(-age),acceptedAt:null,completedAt:null,blockedAt:null,dailyCost:null,ownerNote:"",result:"",confirmClose:state==="review",progress:0,kudos:0,events:[{at:stamp(-age),text:"Utworzono temat"}]};
  if(!["new","rejected"].includes(state)){x.acceptedAt=stamp(1-age);x.events.push({at:x.acceptedAt,text:"Przyjęto odpowiedzialność"});}
  if(state==="rejected")x.events.push({at:stamp(2-age),text:"Odrzucono duplikat zgłoszenia"});
  if(["in_progress","blocked","review","done"].includes(state)){x.progress=50;x.events.push({at:stamp(2-age),text:"Rozpoczęto realizację"});}
  if(state==="blocked"){x.blockedAt=stamp(4-age);x.dailyCost=500*(i%4+1);x.ownerNote="Brak potwierdzenia terminu od dostawcy";x.escalatedTo=p.manager||"6";x.escalatedBy=p.id;x.escalationNote=x.ownerNote;x.escalatedAt=x.blockedAt;x.events.push({at:x.blockedAt,text:"Eskalacja → "+nameOf(x.escalatedTo)+" · "+x.ownerNote});}
  if(["review","done"].includes(state)){x.progress=100;x.result="Wynik uzgodniono z działem "+a.team+" i ujęto w planie projektu.";const at=stamp(5+i%9-age);if(state==="done")x.completedAt=at;x.events.push({at,text:state==="done"?"Zakończono realizację":"Przekazano do potwierdzenia"});}
  if(i>=54&&i%6!==5&&db.items.at(-2)?.status==="done")x.depends=[db.items.at(-2).id];
  assign(x,p.id,a.id);if(state==="done"&&i%4===0){x.kudos=1;x.events.push({at:stamp(15-age),actor:a.id,text:"Podziękowanie za współpracę"});}
  db.items.push(x);
 }
 const r=db.items.find(x=>x.id==="R-125");Object.assign(r,{title:"Potwierdzić termin dostawy zaworów · Vega",description:"Brakuje daty dostawy do planu montażu. Przekaż sprawę kupcowi i ustal termin z dostawcą.",author:"1",source:"PMSO",priority:"Wysoki",confirmClose:true,depends:["T-101"]});r.events[0].actor="1";
 db.items.unshift(db.items.splice(db.items.indexOf(r),1)[0]);return db;
}
function seedStrategy(db){
 const plans=[
 ["Ujednolicić pracę projektową i wcześniej wykrywać ryzyko"],
 ["Przyspieszyć decyzje przekrojowe","Skrócić czas oczekiwania na decyzję","Cotygodniowy przegląd eskalacji","Czas decyzji",6,3,"dni"],
 ["Ograniczyć zmiany po wydaniu dokumentacji","Zwiększyć kompletność dokumentacji","Przeglądy przed wydaniem rysunków","Kompletne pakiety",82,96,"%"],
 ["Zwiększyć przewidywalność dostaw","Uzyskać potwierdzenia dostaw krytycznych","Przegląd zobowiązań dostawców","Potwierdzone terminy",74,95,"%"],
 ["Stabilizować plan montażu","Zwiększyć gotowość stanowisk","Przegląd gotowości do prób","Gotowe stanowiska",80,98,"%"],
 ["Skrócić czas od odbioru do wysyłki","Zapewnić transport przed odbiorem","Rezerwacje z wyprzedzeniem","Czas do wysyłki",5,2,"dni"],
 ["Zapewnić dostęp do aktualnych danych","Zwiększyć dostępność raportów","Nadzór nad odświeżaniem","Dostępność raportów",97,99,"%"]];
 db.directions={};
 db.goals.forEach((g,i)=>Object.assign(g,{start:iso(-90+i*4),due:iso(90-i*8)}));
 db.goals[1].weight=20;
 plans.forEach(([direction,title,initiative,kpi,current,target,unit],i)=>{
  let team=C.teams[i];db.directions[team]=direction;if(!i)return;
  const id="G-"+String(3+i*2).padStart(2,"0"),child="G-"+String(4+i*2).padStart(2,"0");
  const base={team,desc:"",start:iso(-88+i),due:iso(70+i*2),events:[]};
  db.goals.push({...base,id,title,type:"team",parent:"G-01",weight:[20,10,15,20,15,10,10][i],kpi,current,target,unit},{...base,id:child,title:initiative,type:"initiative",parent:id,weight:100,start:iso(-70+i*3),due:iso(35+i*4),events:[]});
  const pool=db.items.filter(x=>x.team===team&&!x.goalId&&x.start>=iso(-70+i*3)&&!["rejected","parked"].includes(x.status));
  const chosen=[pool.find(x=>x.status==="done"),pool.find(x=>x.status==="in_progress"||x.status==="accepted"),pool.find(x=>x.status==="new"||x.status==="blocked")];
  const unique=[...new Set([...chosen.filter(Boolean),...pool])].slice(0,3);
  unique.forEach((x,j)=>Object.assign(x,{goalId:child,weight:[30,40,30][j]}));
 });
 return db;
}
function strategyTools(){
 return '<div class="toolbar"><div class="seg">'+[["overview","Strategie działów"],["tree","Drzewo celów"],["plan","Oś czasu"]].map(([key,title])=>'<button class="'+(V.strat===key?'active':'')+'" data-action="strat" data-id="'+key+'">'+title+'</button>').join("")+'</div>'+departmentSelect()+'</div>';
}
function departmentSelect(){return '<select class="control" data-filter="department" aria-label="Dział strategiczny">'+opt([["all","Wszystkie działy"],...C.teams],V.department)+'</select>'}
function portfolio(){
 const teams=C.teams.filter(t=>V.department==="all"||V.department===t);
 const roots=S.goals.filter(g=>g.type==="company");
 const intro=head("Strategie i cele","Kierunki działów, cele biznesowe i postęp powiązanych prac.",btn("+ Cel / inicjatywa","newgoal","",""))+strategyTools();
 if(V.strat==="plan")return intro+planView();
 if(V.strat==="tree")return intro+(V.department==="all"?S.goals.filter(g=>!g.parent):S.goals.filter(g=>g.team===V.department&&(g.type==="team"||!g.parent))).map(g=>goalBox(g)).join("")+'<p class="fine">Pełny wynik wymaga sumy wag 100% na każdym poziomie. KPI jest mierzony oddzielnie.</p>';
 return intro+roots.map(g=>'<div class="hero"><div><div class="eyebrow">Cel firmy · '+fmtDate(g.start)+' – '+fmtDate(g.due)+'</div><h2>'+esc(g.title)+'</h2><p>Postęp prac: '+progressText(g)+' · '+esc(g.kpi||"KPI")+' '+fmtNum(g.current,1)+' → '+fmtNum(g.target,1)+' '+esc(g.unit)+'</p></div>'+'<div class="flex">'+btn("Action Plan","apParent",attr("id",g.id),"outline small")+planBadge(g)+btn("Pokaż na osi","strat",attr("id","plan"),"")+'</div></div>').join("")+'<div class="grid grid2">'+teams.map(t=>{
 const goals=S.goals.filter(g=>g.team===t&&g.type==="team");
 return card(t,'<h3>'+esc(S.directions[t]||"Brak opisu strategii")+'</h3>'+goals.map(g=>{
 const kids=S.goals.filter(k=>k.parent===g.id),ts=S.items.filter(x=>kids.some(k=>k.id===x.goalId)&&!["rejected","parked"].includes(x.status));
 return '<div class="objective"><div class="fine">'+esc(goal(g.parent)?.title||"Cel niezależny")+'</div><div class="flex between"><strong>'+esc(g.title)+'</strong><b>'+progressText(g)+'</b></div>'+pp(goalProgress(g.id).progress)+'<div class="small">'+esc(g.kpi||"KPI")+' · '+fmtNum(g.current,1)+' → '+fmtNum(g.target,1)+' '+esc(g.unit)+'</div><div class="fine">'+fmtDate(g.start)+' – '+fmtDate(g.due)+' · Inicjatywy: '+kids.length+' · Zadania i tematy: '+ts.length+'</div><div class="flex">'+btn("Action Plan","apParent",attr("id",g.id),"outline small")+planBadge(g)+'</div></div>'}).join("")+(goals.length?"":empty("Brak celów działu"))+'<div class="flex">'+btn("Cele i zadania","deptTree",attr("id",t),"outline small")+btn("Oś czasu","deptPlan",attr("id",t),"secondary small")+'</div>',btn("Edytuj kierunek","direction",attr("id",t),"outline small"));
 }).join("")+'</div>';
}
function progressText(g){const p=goalProgress(g.id);return p.valid?fmtNum(p.progress,1)+"%":"Niepełne wagi"}
function strategicTimelineModel(items=S.items){
 let list=[];
 function add(g,n){
  if(g.type!=="company"&&V.department!=="all"&&g.team!==V.department)return;
  const children=S.goals.filter(c=>c.parent===g.id&&(V.department==="all"||c.team===V.department)),tasks=items.filter(x=>x.goalId===g.id&&!["rejected","parked"].includes(x.status));
  if(g.type==="company"&&V.department!=="all"&&!children.length)return;
  list.push([g,n,children.length+tasks.length]);
  if(V.fold.has(g.id))return;
  children.forEach(c=>add(c,n+1));tasks.forEach(x=>list.push([x,n+1,0]));
 }
 S.goals.filter(g=>!g.parent).forEach(g=>add(g,0));
 const span=Number(V.span),start=iso(V.offset-span/2),end=iso(V.offset+span/2-1);
 return {list,span,start,end};
}
function planView(){
 const {list,span,start,end}=strategicTimelineModel();
 const pos=d=>(parseDay(d)-parseDay(start))/86400000/span*100;
 const axis=Array.from({length:8},(_,i)=>'<span>'+shortDate(iso(V.offset-span/2+i*span/8))+'</span>').join("");
 const toolbar='<div class="toolbar">'+btn("‹","shift",attr("id","-1"),"outline small")+btn("Dzisiaj","shift",attr("id","0"),"outline small")+btn("›","shift",attr("id","1"),"outline small")+'<select class="control" data-filter="span" aria-label="Horyzont">'+opt([[56,"8 tygodni"],[112,"16 tygodni"],[224,"32 tygodnie"],[392,"56 tygodni"]],span)+'</select>'+btn("Rozwiń wszystko","expand","","outline small")+btn("Tylko cele","collapse","","outline small")+btn("Eksport Gantta do PDF","ganttPdf",attr("track","strategic"),"outline small")+'<span class="fine">'+fmtDate(start)+' – '+fmtDate(end)+'</span></div>';
 const body=list.map(([g,n,count])=>{
 const task=!!g.kind,left=cap(pos(g.start)),right=cap(pos(g.due)+100/span),pct=task?cap(g.progress):goalProgress(g.id).progress,action=task?'data-open="'+esc(g.id)+'"':'data-action="editgoal" '+attr("id",g.id);
 const dates=fmtDate(g.start)+" – "+fmtDate(g.due),info=task?nameOf(g.owner)+" · "+fmtNum(g.weight)+"% wagi":g.team+" · "+C.goals[g.type];
 return (g.type==="team"?'<div class="groupbar"><strong>'+esc(g.team)+'</strong> · '+esc(S.directions[g.team]||"")+'</div>':"")+'<div class="roadlabel" style="padding-left:'+(6+12*n)+'px">'+(count?'<button data-action="fold" '+attr("id",g.id)+' aria-expanded="'+!V.fold.has(g.id)+'" aria-label="Rozwiń lub zwiń '+esc(g.title)+'">'+(V.fold.has(g.id)?"▸":"▾")+'</button>':"")+'<button '+action+'><small>'+esc(info)+'</small>'+esc(g.title)+'<small>'+dates+' · '+(task?pct+"%":progressText(g))+'</small></button></div><div class="timeline road">'+(pos(iso())>=0&&pos(iso())<100?'<div class="todayline" style="left:'+pos(iso())+'%"></div>':"")+(task&&(!g.start||!g.due)?'<small class="fine">Bez harmonogramu</small>':right>left?'<button '+action+' title="'+esc(g.title+" · "+dates)+'" class="planbar '+(task?g.status:g.type)+'" style="left:'+left+'%;width:'+(right-left)+'%"><i style="width:'+cap(pct)+'%"></i><strong>'+fmtNum(pct)+'%</strong></button>':'<small class="fine">'+(g.due<start?"← Przed okresem":"Po okresie →")+'</small>')+'</div>';
 }).join("");
 return toolbar+'<p class="fine">Pasek pokazuje planowany okres, a wypełnienie postęp prac. Pomarańczowa linia oznacza dzisiaj. Kliknij strzałkę przy celu, aby zobaczyć zadania.</p><div class="card" style="padding:0;overflow:auto"><div class="gantt"><div class="gantt-grid roadmap"><div class="groupbar" style="grid-column:1">Cel / inicjatywa / zadanie</div><div class="timeaxis">'+axis+'</div>'+body+'</div></div></div>'+(body?"":empty("Brak celów dla tego działu"));
}

try{const raw=localStorage.getItem(C.key);S=raw?JSON.parse(raw):seedStrategy(buildDemo());if(S.schema!==1||!Array.isArray(S.items)||!Array.isArray(S.goals))throw new Error("model");}catch(e){S=seedStrategy(buildDemo());storageOk=false;}
S.revision=C.version;
let V={strat:"overview",department:"all",fold:new Set(),span:224,offset:0,track:"work",scope:"all",page:"dashboard",team:"all",status:"all",query:"",mode:"list",ganttGroup:"team",ganttShift:0,ganttDeps:"all",ganttSort:"start",ganttFocus:"all",mapId:"D-104",reviewFrom:iso(-30),reviewTo:iso(),snapshot:"",knowledgeQuery:"",modal:null};
const sideGroups=[
 ["PRACA",[["dashboard","◫","Centrum dowodzenia"],["day","✓","My Day"],["requests","↻","Request Center"],["tasks","▤","Zadania"],["parking","◷","Parking"],["timeline","▥","Team Timeline"]]],
 ["ZARZĄDZANIE",[["strategy","◎","Strategie i cele"],["decisions","⚑","Decision Center"],["map","⋈","Mapa zależności"],["analytics","▧","Management Analytics"]]],
 ["ROZWÓJ",[["knowledge","✦","Wiedza i usprawnienia"],["review","≡","Management Review"],["requirements","▤","Wymagania"],["help","?","FAQ i pomoc"]]]
];
const pageName=k=>sideGroups.flatMap(g=>g[1]).find(x=>x[0]===k)?.[2]||"Start";
function persist(){try{localStorage.setItem(C.key,JSON.stringify(S));storageOk=true;}catch(e){storageOk=false;toast("Nie udało się zapisać lokalnie. Dane bieżącej sesji pozostają w pamięci.");}}
let toastTimer;
function toast(message){const t=$("toast");t.textContent=message;if(S?.language==="en"&&t.firstChild)translateNode(t.firstChild);t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),3100);}
function item(id){return S.items.find(x=>x.id===id);}
function goal(id){return S.goals.find(x=>x.id===id);}
// Demonstration-only screen masking. Actual access control must live in an authenticated backend.
const confidentialTitle=()=>S.language==="en"?"Confidential item":"Temat poufny";
const confidentialActionTitle=()=>S.language==="en"?"Confidential action":"Działanie poufne";
function canSeeSecretItem(x){return !!x&&[x.author,x.owner,...(x.status==="blocked"?[x.escalatedTo]:[])].includes(me().id);}
function canSeeSecretAction(parent,a){return !!a&&(canSeeSecretItem(parent)||a.assignee===me().id||a.createdBy===me().id);}
function canPublishSecret(x){return !!x?.confidential&&x.author===me().id;}
function itemSecretOpen(x){return !!x?.confidential&&canSeeSecretItem(x)&&V.secret?.kind==="item"&&V.secret.parent===x.id;}
function actionSecretOpen(parent,a){return itemSecretOpen(parent)||!!a&&canSeeSecretAction(parent,a)&&V.secret?.kind==="action"&&V.secret.parent===parent.id&&V.secret.action===a.id;}
function publicTitle(x){return x.confidential?confidentialTitle():x.title;}
function publicAction(a){return {id:a.id,title:confidentialActionTitle(),assignee:a.assignee,createdBy:a.createdBy,createdAt:a.createdAt,updatedAt:a.updatedAt,completedAt:a.completedAt,due:a.due,status:a.status,progress:a.progress,result:"",events:[]};}
function publicItem(x,force=false){
 if(!x.confidential&&!force)return x;
 // Allowlist, not a shallow copy of sensitive content. Keep work and dependency metadata.
 const y={confidential:true,redacted:true,title:confidentialTitle(),description:"",result:"",ownerNote:"",escalationNote:"",labels:[],priority:"—",category:"",impact:"",impactType:"",dailyCost:null,actualCost:null,investment:null,benefit:null,kudos:0,events:(x.events||[]).map(e=>({at:e.at,actor:e.actor,text:S.language==="en"?"Confidential event":"Zdarzenie poufne"})),blockHistory:(x.blockHistory||[]).map(b=>({start:b.start,end:b.end,decisionMaker:b.decisionMaker,decisionMakerName:b.decisionMakerName,blockHolder:b.blockHolder,blockHolderName:b.blockHolderName,recordedBy:b.recordedBy,recordedByName:b.recordedByName,escalatedTo:b.escalatedTo,result:""})),actionPlan:(x.actionPlan||[]).map(publicAction),decisionRequests:(x.decisionRequests||[]).map(publicDecision)};
 for(const k of ["id","kind","status","team","source","author","owner","role","start","due","progress","goalId","weight","depends","createdAt","acceptedAt","completedAt","blockedAt","escalatedAt","escalatedBy","escalatedTo","confirmClose"])y[k]=x[k];
 return y;
}
function publicLabels(items=S.items){const priv=new Set(items.filter(x=>x.confidential).flatMap(x=>x.labels||[])),pub=new Set(items.filter(x=>!x.confidential).flatMap(x=>x.labels||[]));return (S.labels||[]).filter(l=>!priv.has(l)||pub.has(l));}
function publicSnapshots(snapshots=S.snapshots,live=S.items){const secretIds=new Set(live.filter(x=>x.confidential).map(x=>x.id));return (snapshots||[]).map(s=>({...s,items:(s.items||[]).map(x=>publicItem(x,secretIds.has(x.id)))}));}
function publicExport(){return {...S,confidentialRedacted:true,items:S.items.map(x=>publicItem(x)),labels:publicLabels(),snapshots:publicSnapshots()};}
function secretParticipants(x){return [...new Set([x.author,x.owner,x.escalatedTo,...(x.actionPlan||[]).flatMap(a=>[a.createdBy,a.assignee]),...(x.decisionRequests||[]).flatMap(d=>[d.requester,d.decider])].filter(Boolean))].map(nameOf).join(" · ");}
function secretPanel(allowed,action,parentId,actionId="",context="parent"){
 return '<div class="secret-panel"><div class="secret-mosaic" aria-hidden="true"><div class="secret-lock">🔒</div></div><div class="secret-panel-content"><h3>Treść ukryta</h3><p>'+(allowed?"Pokaż treść tylko wtedy, gdy chcesz ją świadomie wyświetlić.":"Nie masz uprawnień do wyświetlenia treści.")+'</p>'+(allowed?btn("Pokaż treść","secretReveal",attr("parent",parentId)+" "+attr("id",actionId)+" "+attr("context",context)+" "+attr("scope",action?"action":"item"),"secret-show"):"")+'</div></div>';
}
function showMaskedItem(x){
 V.secret=null;V.modal={type:"secretItem",id:x.id};
 const masked=publicItem(x),rel=[...(x.depends||[]),...depsAfter(x.id).map(a=>a.id)],actions=planActions(masked);
 const body='<div class="flex between"><div class="flex">'+pill("Poufne","secret")+st(x)+'</div><span class="fine">'+esc(x.id)+'</span></div><h2 class="section secret-heading">'+esc(confidentialTitle())+'</h2>'+secretPanel(canSeeSecretItem(x),false,x.id)+'<div class="grid grid2 section"><div class="mini-stat"><span class="fine">Osoby zaangażowane</span><strong style="font-size:14px">'+esc(secretParticipants(x)||"—")+'</strong><span class="fine"><span>Właściciel tematu</span>: '+esc(nameOf(x.owner))+'</span></div><div class="mini-stat"><span class="fine">Termin / plan</span><strong style="font-size:16px">'+fmtDate(x.due)+'</strong><span class="fine">Start: '+fmtDate(x.start)+'</span></div><div class="mini-stat"><span class="fine">Postęp</span><strong>'+cap(x.progress)+'%</strong>'+pp(x.progress)+'</div><div class="mini-stat"><span class="fine">Powiązania</span><strong>'+rel.length+'</strong><span class="fine">'+esc(rel.join(" · ")||"—")+'</span>'+(x.goalId?'<div class="fine">'+esc(x.goalId)+'</div>':"")+'</div></div>'+(actions.length?'<section class="ap-panel section"><div class="ap-head"><h3>Action Plan</h3>'+planBadge(masked)+'</div><div class="ap-rows">'+actions.map(a=>apRow(masked,a)).join("")+'</div></section>':"")+decisionPanel(masked)+'<p class="fine">Tryb demo: maskowanie ekranu, nie ochrona danych. Używaj wyłącznie danych fikcyjnych.</p>';
 modal("Temat poufny",body,btn("Mapa zależności","openMap",attr("id",x.id),"outline")+btn("Zamknij","close","","outline"));
}
function showMaskedAction(parent,a,context="parent"){
 V.secret=null;V.modal={type:"secretAction",parentId:parent.id,actionId:a.id,context};
 const body='<div class="flex between"><div class="flex">'+pill("Poufne","secret")+pill(...planStatus(a))+'</div><span class="fine">'+esc(a.id)+'</span></div><h2 class="section secret-heading">'+esc(confidentialActionTitle())+'</h2>'+secretPanel(canSeeSecretAction(parent,a),true,parent.id,a.id,context)+'<div class="grid grid2 section"><div class="mini-stat"><span class="fine">Wykonawca</span><strong style="font-size:16px">'+esc(nameOf(a.assignee))+'</strong><span class="fine"><span>Zlecił</span>: '+esc(nameOf(a.createdBy))+'</span></div><div class="mini-stat"><span class="fine">Termin</span><strong style="font-size:16px">'+fmtDate(a.due)+'</strong><span class="fine">'+cap(a.progress)+'%</span>'+pp(a.progress)+'</div></div><div class="ap-parent section"><span class="fine">Temat nadrzędny</span><button class="linkbtn" data-action="apParent" '+attr("id",parent.id)+'>'+esc(parent.id+" · "+confidentialTitle())+'</button></div>';
 modal("Działanie poufne",body,btn(context==="day"?"Zamknij":"Wróć do Action Plan","apBack","","outline"));
}
function revealSecret(parentId,scope,actionId,context){
 const parent=item(parentId);if(!parent?.confidential)return;
 if(scope==="item"&&canSeeSecretItem(parent)){V.secret={kind:"item",parent:parentId,animate:true};showItem(parentId);return;}
 const a=planActions(parent).find(a=>a.id===actionId);
 if(scope==="action"&&canSeeSecretAction(parent,a)){V.secret={kind:"action",parent:parentId,action:actionId,context,animate:true};actionForm(parentId,actionId,context);}
}
function requestSecretPublish(id){
 const x=item(id);if(!canPublishSecret(x)||!itemSecretOpen(x))return;
 V.secret=null;V.modal={type:"publishSecret",id};
 modal("Upublicznić temat?",'<div class="approval" style="display:block"><strong>Uwaga: zmiana widoczności</strong><p>Treść tematu, historia, Action Plan i wnioski decyzyjne staną się dostępne dla wszystkich użytkowników, również w wyszukiwaniu i eksportach.</p><p class="fine">'+esc(id)+'</p></div>',btn("Anuluj","secretPublishCancel",attr("id",id),"outline")+btn("Potwierdź i upublicznij","secretPublishYes",attr("id",id),"danger"));
}
function publishSecret(id){
 const x=item(id);if(V.modal?.type!=="publishSecret"||V.modal.id!==id||!canPublishSecret(x))return;
 x.confidential=false;
 for(const l of (x.labels||[]))if(!S.labels.includes(l))S.labels.push(l);
 (x.events||(x.events=[])).push({at:now(),actor:me().id,type:"confidentialityChanged",from:"confidential",to:"public",text:"Zmieniono poufność: temat udostępniony publicznie"});
 V.secret=null;persist();render();showItem(id);toast("Temat jest teraz publiczny");
}
function hideSecret(){
 const state=V.secret;V.secret=null;if(!state)return;
 const x=item(state.parent);if(!x)return closeModal();
 if(state.kind==="decision"){const d=findDecision(x,state.decision);if(d){showDecisionMasked(x,d);return;}}
 if(state.kind==="action"){const a=planActions(x).find(a=>a.id===state.action);if(a){showMaskedAction(x,a,state.context);return;}}
 showMaskedItem(x);
}
function log(x,text){(x.events||(x.events=[])).push({at:now(),text,actor:me().id});}
const decisionRequests=x=>Array.isArray(x?.decisionRequests)?x.decisionRequests:[];
const decisionStatus=d=>({pending:["Oczekuje na decyzję","amber"],approved:["Zatwierdzono","green"],rejected:["Odrzucono","red"],returned:["Do uzupełnienia","blue"]}[d.status]||["Nieznany","gray"]);
const decisionTitle=()=>S.language==="en"?"Confidential decision request":"Poufny wniosek decyzyjny";
function publicDecision(d){return {id:d.id,title:decisionTitle(),status:d.status,requester:d.requester,decider:d.decider,due:d.due,createdAt:d.createdAt,updatedAt:d.updatedAt,decidedAt:d.decidedAt,events:[]};}
const findDecision=(x,id)=>decisionRequests(x).find(d=>d.id===id);
const canRequestDecision=x=>!!x&&active(x)&&[x.author,x.owner].includes(me().id);
const canSeeDecision=(x,d)=>!!d&&(canSeeSecretItem(x)||d.requester===me().id||d.decider===me().id);
const decisionOpen=(x,d)=>!x.confidential||itemSecretOpen(x)||!!d&&canSeeDecision(x,d)&&V.secret?.kind==="decision"&&V.secret.parent===x.id&&V.secret.decision===d.id;
const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||"")&&Number.isFinite(parseDay(d));
function evidenceLinks(value){
 const links=String(value||"").split(/\s+/).filter(t=>/^https?:\/\/[^\s]+$/i.test(t)).slice(0,8);
 return links.length?'<div class="evidence-links">'+links.map((u,i)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer" data-no-i18n>'+esc(u)+'</a>').join("")+'</div>':"";
}
function decisionRow(x,d){
 const masked=x.confidential&&(x.redacted||!decisionOpen(x,d)),v=masked?publicDecision(d):d,late=v.status==="pending"&&v.due<iso();
 return '<div class="decision-row"><div class="rowmain"><span class="fine">'+esc(v.id)+' · '+esc(nameOf(v.decider))+'</span><button class="ap-title" data-action="decisionOpen" '+attr("parent",x.id)+' '+attr("id",v.id)+'>'+esc(v.title)+'</button><span class="fine">'+esc(x.id+" · "+publicTitle(x))+'</span></div><div class="decision-row-state">'+pill(...decisionStatus(v))+'<span class="fine '+(late?"duedanger":"")+'">'+fmtDate(v.due)+'</span></div></div>';
}
function decisionPanel(x){
 const list=decisionRequests(x);
 if(!canRequestDecision(x)&&!list.length)return "";
 const canCreate=canRequestDecision(x)&&!x.redacted&&(!x.confidential||itemSecretOpen(x));
 return '<section class="ap-panel section"><div class="ap-head"><div><h3>Decision Request</h3><span class="fine">Decyzja nie zamyka tematu nadrzędnego.</span></div>'+(canCreate?btn("+ Poproś o decyzję","decisionNew",attr("parent",x.id),""):"")+'</div>'+(list.length?list.map(d=>decisionRow(x,d)).join(""):empty("Brak wniosków decyzyjnych"))+'</section>';
}
function allDecisions(xs=S.items){return xs.flatMap(x=>decisionRequests(x).map(d=>({x,d}))).sort((a,b)=>a.d.due.localeCompare(b.d.due));}
function decisionQueue(xs=S.items,personal=false){
 const all=allDecisions(xs),pending=all.filter(({d})=>d.status==="pending"&&(!personal||d.decider===me().id)),sent=all.filter(({d})=>personal?d.requester===me().id:d.status!=="pending");
 const rowset=xs=>xs.length?xs.map(({x,d})=>decisionRow(x,d)).join(""):empty("Brak wniosków");
 return '<div class="grid grid2 section">'+card(personal?"Decision Request · Do mnie":"Decision Request · Oczekujące",rowset(pending))+card(personal?"Moje wnioski decyzyjne":"Wnioski · Historia i uzupełnienia",rowset(sent))+'</div>';
}
function showDecisionMasked(x,d){
 V.secret=null;V.modal={type:"decisionMasked",parentId:x.id,decisionId:d.id};
 modal("Poufny wniosek decyzyjny",'<div class="flex between">'+pill("Poufne","secret")+pill(...decisionStatus(d))+'</div><div class="secret-panel section"><div class="secret-mosaic" aria-hidden="true"><div class="secret-lock">🔒</div></div><div class="secret-panel-content"><h3>Treść ukryta</h3><p>'+(canSeeDecision(x,d)?"Pokaż treść tylko wtedy, gdy chcesz ją świadomie wyświetlić.":"Nie masz uprawnień do wyświetlenia treści.")+'</p>'+(canSeeDecision(x,d)?btn("Pokaż treść","decisionReveal",attr("parent",x.id)+" "+attr("id",d.id),"secret-show"):"")+'</div></div><p class="fine">'+esc(d.id+" · "+nameOf(d.decider))+' · '+fmtDate(d.due)+'</p>',btn("Zamknij","close","","outline"));
}
function revealDecision(parentId,id){const x=item(parentId),d=findDecision(x,id);if(!x?.confidential||!canSeeDecision(x,d))return;V.secret={kind:"decision",parent:parentId,decision:id,animate:true};showDecision(parentId,id);}
function decisionParentLink(x){return '<div class="ap-parent"><span class="fine">Temat nadrzędny</span><button class="linkbtn" data-action="open" '+attr("id",x.id)+'>'+esc(x.id+" · "+(x.confidential&&!itemSecretOpen(x)?confidentialTitle():x.title))+'</button></div>';}
function decisionForm(parentId,id=""){
 const x=item(parentId),old=id?findDecision(x,id):null;if(!x||!canRequestDecision(x)||id&&(!old||old.status!=="returned"||old.requester!==me().id))return;
 if(x.confidential&&!itemSecretOpen(x)&&!(old&&decisionOpen(x,old)))return showMaskedItem(x);
 if(!x.confidential)V.secret=null;
 const d=old||{title:"",description:"",due:iso(3),decider:"",exposure:null,recommendation:"A",options:[],evidence:""};
 V.modal={type:"decisionEdit",parentId,decisionId:id};
 const opts=["A","B","C"].map((k,i)=>{const o=d.options.find(a=>a.key===k)||{};return '<div class="decision-option full"><div class="decision-letter">'+k+'</div><div class="formgrid"><label class="full">Wariant '+k+(i===0?" *":"")+'<input name="name'+k+'" maxlength="140" '+(i===0?"required":"")+' value="'+esc(o.title||"")+'"></label>'+inputLabel("Koszt (PLN)","cost"+k,o.cost,"number",'min="0" step="0.01"')+inputLabel("Szacowana korzyść (PLN)","benefit"+k,o.benefit,"number",'min="0" step="0.01"')+'<label class="full">Termin, ryzyka i konsekwencje<textarea name="risk'+k+'" maxlength="1500">'+esc(o.risk||"")+'</textarea></label></div></div>';}).join("");
 modal(old?"Uzupełnij wniosek":"Wniosek o decyzję",decisionParentLink(x)+'<form id="decisionForm" class="formgrid"><label class="full">Czego dotyczy decyzja? *<input name="title" required maxlength="160" value="'+esc(d.title)+'"></label><label class="full">Dlaczego potrzebna jest decyzja?<textarea name="description" maxlength="2500">'+esc(d.description)+'</textarea></label><label>Decydent *<select name="decider" required>'+apAssigneeOptions(d.decider)+'</select></label>'+inputLabel("Termin decyzji *","due",d.due,"date","required")+inputLabel("Ekspozycja przy braku działania (PLN)","exposure",d.exposure,"number",'min="0" step="0.01"')+selectLabel("Rekomendowany wariant","recommendation",["A","B","C"],d.recommendation)+opts+'<label class="full">Linki do materiałów (opcjonalnie)<textarea name="evidence" placeholder="https://..." maxlength="2000">'+esc(d.evidence||"")+'</textarea></label><div class="error full" id="formError" role="alert"></div></form>',btn("Anuluj","open",attr("id",x.id),"outline")+'<button class="btn" form="decisionForm" type="submit">Przekaż do decyzji</button>');
}
function decisionAudit(x,d,label,details=""){
 const e={at:now(),actor:me().id,label,details};(d.events||(d.events=[])).push(e);
 (x.events||(x.events=[])).push({at:e.at,actor:e.actor,type:"decisionRequest",decisionId:d.id,text:"Decision Request · "+d.id+" · "+label+(details?" · "+details:"")});
}
function saveDecision(f){
 const m=V.modal;if(m?.type!=="decisionEdit")return;const x=item(m.parentId),old=m.decisionId?findDecision(x,m.decisionId):null;
 if(!canRequestDecision(x)||m.decisionId&&(!old||old.status!=="returned"||old.requester!==me().id)||x.confidential&&!itemSecretOpen(x)&&!(old&&decisionOpen(x,old)))return;
 const data=new FormData(f),read=k=>String(data.get(k)||"").trim(),err=$("formError");
 const options=["A","B","C"].map(k=>({key:k,title:read("name"+k),cost:num(read("cost"+k)),benefit:num(read("benefit"+k)),risk:read("risk"+k)})).filter(o=>o.title);
 if(!read("title")||!person(read("decider"))||!validDate(read("due"))||!options.length||!options.some(o=>o.key===read("recommendation"))){err.textContent="Uzupełnij decydenta, termin i rekomendowany wariant.";return;}
 if([num(read("exposure")),...options.flatMap(o=>[o.cost,o.benefit])].some(v=>v!==null&&v<0)){err.textContent="Wartości nie mogą być ujemne.";return;}
 const payload={title:read("title"),description:read("description"),decider:read("decider"),due:read("due"),exposure:num(read("exposure")),recommendation:read("recommendation"),options,evidence:read("evidence"),status:"pending",updatedAt:now(),outcome:null,selected:null,decidedAt:null};
 let d=old;
 if(old){const previous={...old,events:undefined,revisions:undefined};(old.revisions||(old.revisions=[])).push(previous);Object.assign(old,payload);}
 else{const seq=1+Math.max(0,...decisionRequests(x).map(d=>Number(d.id.split("-").at(-1))||0));d={...payload,id:"DR-"+x.id+"-"+String(seq).padStart(2,"0"),requester:me().id,createdAt:now(),events:[]};(x.decisionRequests||(x.decisionRequests=[])).push(d);}
 decisionAudit(x,d,old?"Ponownie przekazano do decyzji":"Przekazano do decyzji",nameOf(d.decider)+" · "+d.due+" · "+d.title);
 V.secret=null;persist();render();showDecision(x.id,d.id);toast("Wniosek przekazany");
}
function showDecision(parentId,id){
 const x=item(parentId),d=findDecision(x,id);if(!x||!d)return;if(x.confidential&&!decisionOpen(x,d))return showDecisionMasked(x,d);if(!x.confidential)V.secret=null;
 V.modal={type:"decisionDetail",parentId,decisionId:id};
 const options=d.options||[],canDecide=d.status==="pending"&&d.decider===me().id;
 const cards=options.map(o=>'<section class="decision-variant '+(d.recommendation===o.key?"recommended":"")+'"><div class="flex between"><strong>'+esc(o.key+". "+o.title)+'</strong>'+(d.recommendation===o.key?pill("Rekomendacja","blue"):"")+'</div><div class="grid grid2 section"><div class="mini-stat"><span class="fine">Koszt</span><strong>'+money(o.cost)+'</strong></div><div class="mini-stat"><span class="fine">Korzyść</span><strong>'+money(o.benefit)+'</strong></div></div><p class="small">'+esc(o.risk||"—")+'</p></section>').join("");
 const outcome=d.outcome?'<div class="approval"><strong>'+esc(decisionStatus(d)[0])+' · '+esc(nameOf(d.decidedBy))+' · '+fmtDate(d.decidedAt)+'</strong><div>'+esc(d.selected||"")+' '+esc(d.outcome)+'</div></div>':"";
 const form=canDecide?'<form id="decisionResponse" class="formgrid section"><label>Rozstrzygnięcie *<select name="status" required>'+opt([["approved","Zatwierdź wariant"],["rejected","Odrzuć wniosek"],["returned","Zwróć do uzupełnienia"]],"approved")+'</select></label><label>Akceptowany wariant<select name="selected">'+opt(options.map(o=>[o.key,o.key+" · "+o.title]),d.recommendation)+'</select></label><label class="full">Uzasadnienie / warunki decyzji *<textarea name="note" required maxlength="2500"></textarea></label><div class="error full" id="formError" role="alert"></div></form>':"";
 const history='<details class="section ap-fold"><summary>Historia wniosku ('+(d.events||[]).length+')</summary><div class="audit">'+(d.events||[]).slice().reverse().map(e=>'<p><strong>'+esc(nameOf(e.actor)+" · "+e.label)+'</strong><small>'+esc(new Date(e.at).toLocaleString(locale()))+'</small><div class="fine">'+esc(e.details)+'</div></p>').join("")+'</div></details>';
 modal("Decision Request",decisionParentLink(x)+'<div class="flex between"><span class="fine">'+esc(d.id)+'</span>'+pill(...decisionStatus(d))+'</div><h2>'+esc(d.title)+'</h2><p>'+esc(d.description||"")+'</p><div class="grid grid3 section"><div class="mini-stat"><span class="fine">Decydent</span><strong style="font-size:15px">'+esc(nameOf(d.decider))+'</strong></div><div class="mini-stat"><span class="fine">Termin decyzji</span><strong style="font-size:15px">'+fmtDate(d.due)+'</strong></div><div class="mini-stat"><span class="fine">Ekspozycja przy braku działania</span><strong style="font-size:15px">'+money(d.exposure)+'</strong></div></div><div class="decision-options section">'+cards+'</div>'+evidenceLinks(d.evidence)+outcome+form+history,btn("Zamknij","close","","outline")+(d.status==="returned"&&d.requester===me().id?btn("Uzupełnij wniosek","decisionEdit",attr("parent",x.id)+" "+attr("id",d.id),""):"")+(canDecide?'<button class="btn" form="decisionResponse" type="submit">Zapisz decyzję</button>':""));
}
function saveDecisionResponse(f){
 const m=V.modal;if(m?.type!=="decisionDetail")return;const x=item(m.parentId),d=findDecision(x,m.decisionId);if(!d||d.status!=="pending"||d.decider!==me().id||!decisionOpen(x,d))return;
 const data=new FormData(f),status=String(data.get("status")||""),selected=String(data.get("selected")||""),note=String(data.get("note")||"").trim();
 if(!["approved","rejected","returned"].includes(status)||!note||status==="approved"&&!d.options.some(o=>o.key===selected)){$("formError").textContent="Uzupełnij rozstrzygnięcie i uzasadnienie.";return;}
 Object.assign(d,{status,selected:status==="approved"?selected:null,outcome:note,decidedAt:now(),decidedBy:me().id,updatedAt:now()});decisionAudit(x,d,decisionStatus(d)[0],(d.selected?d.selected+" · ":"")+note);
 V.secret=null;persist();render();showDecision(x.id,d.id);toast("Decyzja zapisana");
}

function wanted(x){return V.team==="all"||person(x.escalatedTo)?.team===V.team||x.team===V.team||x.source===V.team;}
function waiting(x){return (x.depends||[]).map(item).filter(y=>y&&y.status!=="done");}
function depsAfter(id){return S.items.filter(x=>(x.depends||[]).includes(id));}
function allDownstream(id,seen=new Set()){if(seen.has(id))return [];seen.add(id);return depsAfter(id).flatMap(x=>[x,...allDownstream(x.id,seen)]).filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i);}
function exposure(x){return x.status==="blocked"&&x.blockedAt&&num(x.dailyCost)!==null?Math.round(days(x.blockedAt,iso())*Number(x.dailyCost)):null;}
function blockedDays(x){return x.status==="blocked"&&x.blockedAt?days(x.blockedAt,iso()):0;}
function roi(x){return num(x.investment)!==null&&Number(x.investment)>0&&num(x.benefit)!==null?(Number(x.benefit)-Number(x.investment))/Number(x.investment)*100:null;}
function estimate(x){if(parked(x))return null;return num(S.settings?.estimateRules?.[x.category]);}
function goalProgress(id,stack=new Set(),data=S){if(stack.has(id))return{progress:0,total:0,valid:false};const next=new Set(stack);next.add(id);const gs=data.goals.filter(x=>x.parent===id).map(x=>{const r=goalProgress(x.id,next,data);return{weight:num(x.weight)||0,progress:r.progress,valid:r.valid};});const ts=data.items.filter(x=>x.goalId===id&&!["rejected","parked"].includes(x.status)).map(x=>({weight:num(x.weight)||0,progress:cap(x.progress),valid:true}));const all=[...gs,...ts],total=all.reduce((a,x)=>a+x.weight,0);return {total,progress:all.reduce((a,x)=>a+x.weight*x.progress/100,0),valid:all.length>0&&Math.abs(total-100)<.01&&all.every(x=>x.valid)};}
function metric(label,value,detail,kind="blue"){return '<div class="card metric '+kind+'"><div class="label">'+esc(label)+'</div><div class="big">'+esc(value)+'</div><small>'+esc(detail)+'</small></div>';}
const locale=()=>S?.language==="en"?"en-US":"pl-PL";
const EN=window.RKF_EN||{};
function translatedText(value){
 const t=String(value),trim=t.trim();if(!trim)return t;
 const exact=Object.hasOwn(EN,trim)?EN[trim]:null;if(exact)return t.replace(trim,exact);
 let out=trim;
 // Translate system-generated dynamic labels, preserving embedded names/IDs and free-text notes.
 const rules=[
 [/^Pokaż sieć tematu /,"Show item network "],[/^Zmień profil: /,"Switch profile: "],[/^Rozwiń lub zwiń /,"Expand or collapse "],
 [/^Aktualny opiekun blokady: /,"Current blocker owner: "],[/^Blokada u: /,"Blocker owner: "],
 [/^Blokada jest u (.*)\. Odblokowanie lub przekazanie należy do tej osoby\.$/,"Blocker owner: $1. Only this person can resolve or transfer it."],
 [/^Blokadą zarządza /,"Blocker is managed by "],[/^Blokada jest u /,"Blocker owner: "],
 [/^Wysyła: /,"Sent by: "],[/^Przekazuje: /,"Transferred by: "],[/^Obecny adresat: /,"Current recipient: "],[/^Rejestruje: /,"Recorded by: "],
 [/^Eskalacja(?=[: →])/,"Escalation"],[/^Delegowano blokadę: /,"Blocker delegated: "],[/^Odblokowano · decyzja: /,"Unblocked · decision by: "],
 [/^Zgłoszono blokadę: /,"Blocker reported: "],[/^Przekazano: /,"Transferred: "],[/^Zakończono: /,"Completed: "],[/^Odrzucono: /,"Rejected: "],
 [/^Ponownie otwarto: /,"Reopened: "],[/^Przekazano rezultat do potwierdzenia: /,"Outcome submitted for confirmation: "],
 [/^Utworzono temat dla /,"Item created for "],[/^Utworzono (?=[TRDI]-)/,"Created "],[/^Propozycja terminu /,"Proposed deadline "],
 [/^Oczekujące zależności: /,"Pending dependencies: "],[/^Inicjatywa: /,"Initiative: "],
 [/^Edytuj (?=[TRDIG]-)/,"Edit "],[/^Strategia · /,"Strategy · "],[/^Przegląd (?=\d)/,"Review "],[/^Migawka (?=\d)/,"Snapshot "],
 [/^Postęp prac: /,"Work progress: "],[/^Cel firmy · /,"Company objective · "],[/^Bieżący: /,"Current: "],[/^Cel: /,"Target: "],
 [/^Suma wag bezpośrednich: /,"Sum of direct weights: "],[/^KPI bieżący: /,"Current KPI: "],
 [/^Od: /,"From: "],[/^Przełożony: /,"Manager: "],[/^\+ (.+)$/,"+ $1"],
 [/^(\d+) zdarzeń$/,"$1 events"],[/^(\d+) tematów$/,"$1 items"],[/^(\d+) w realizacji$/,"$1 in progress"],[/^(\d+) dni blokady$/,"$1 days blocked"],[/^(\d+) dni$/,"$1 days"],
 [/^(\d+) z (\d+) z wyceną$/,"$1 of $2 estimated"],[/^(\d+) blokad z wyceną$/,"$1 blockers with estimates"],[/^(\d+) przyjętych tematów$/,"$1 accepted items"],
 [/^(\d+) z (\d+) zakończonych$/,"$1 of $2 completed"],[/^(\d+) zakończonych decyzji$/,"$1 completed decisions"],[/^(\d+) zakończonych$/,"$1 completed"],
 [/^(\d+) niezakończonych$/,"$1 incomplete"],[/^(\d+) aktywne$/,"$1 active"],[/^(\d+) blokady$/,"$1 blocked"],[/^(\d+) oczekuje$/,"$1 waiting"],[/^(\d+) bez normy$/,"$1 without estimate"],
 [/^(\d+[.,]?\d*)% wagi$/,"$1% weight"],[/^Waga (.+)$/,"Weight $1"],[/^waga (.+)$/,"weight $1"],[/^Inicjatywy: /,"Initiatives: "],[/^Zadania i tematy: /,"Tasks and items: "],[/^wynik częściowy: /,"partial progress: "],
 [/^koszt potwierdzony: /,"confirmed cost: "],[/^norma demo$/,"demo rule"],[/^(.+) \(RBG\)$/,"$1 (labor hours)"],[/^(.+) RBG$/,"$1 labor hours"],[/^([\d.,\s]+) zł$/,"$1 PLN"]
 ];
 // Compound UI labels are split on their actual presentation delimiter.
 function segment(str){if(Object.hasOwn(EN,str))return EN[str];for(const [r,repl] of rules){if(r.test(str)){const v=str.replace(r,repl);if(v!==str)return v;}}return str;}
 out=trim.split(" · ").map(segment).join(" · ");
 if(out===trim)out=segment(trim);
 if(out!==trim)return t.replace(trim,out);
 return t;
}
const translatedNodes=new WeakMap(),translatedAttrs=new WeakMap();
function translateNode(n){
 if(!n||n.parentElement?.closest?.("textarea,script,style,[data-no-i18n]"))return;
 const before=n.nodeValue;if(translatedNodes.get(n)===before)return;
 const after=translatedText(before);translatedNodes.set(n,after);if(after!==before)n.nodeValue=after;
}
function translateTree(root){
 if(S?.language!=="en"||!root||!document.createTreeWalker)return;
 const skip=el=>el?.closest?.("textarea,script,style,[data-no-i18n]");
 const walk=document.createTreeWalker(root,4);
 let n;while((n=walk.nextNode()))translateNode(n);
 const nodes=[...(root.matches?.("[title],[aria-label],[placeholder],[label]")?[root]:[]),...(root.querySelectorAll?.("[title],[aria-label],[placeholder],[label]")||[])];
 for(const el of nodes){if(skip(el))continue;const done=translatedAttrs.get(el)||{};for(const attr of ["title","aria-label","placeholder","label"]){if(el.hasAttribute(attr)){const before=el.getAttribute(attr);if(done[attr]===before)continue;const after=translatedText(before);done[attr]=after;if(before!==after)el.setAttribute(attr,after);}}translatedAttrs.set(el,done);}
}
function switchLanguage(lang){if(!["pl","en"].includes(lang))return;S.language=lang;persist();closeModal();render();}
function applyLocale(){
 if(document.documentElement)document.documentElement.lang=S.language==="en"?"en":"pl";
 $("nav").setAttribute?.("aria-label",S.language==="en"?"Navigation":"Nawigacja");$("modal").setAttribute?.("aria-label",S.language==="en"?"Details":"Szczegóły");
 const f=document.querySelector(".foot");if(f)f.innerHTML='RKF MGMT OS <span>rev '+C.version+' · '+(S.language==="en"?"local demo":"demonstrator lokalny")+'</span>';
 translateTree($("nav"));translateTree($("top"));translateTree($("content"));
}

function head(title,subtitle,actions=""){return '<div class="pagehead"><div><div class="eyebrow">'+esc(pageName(V.page))+'</div><h1>'+esc(title)+'</h1><p>'+esc(subtitle)+'</p></div><div class="flex">'+actions+'</div></div>';}
function nav(){
 $("nav").innerHTML='<div class="logo"><div class="mark"></div><div><strong>RKF MGMT OS</strong><small>REV '+C.version+'</small></div></div>'+sideGroups.map(([g,rows])=>'<div class="navgroup">'+g+'</div>'+rows.map(([k,ic,t])=>'<button class="navbtn '+(V.page===k?"active":"")+'" '+route(k)+'><span class="navico" aria-hidden="true">'+ic+'</span>'+esc(t)+'</button>').join("")).join("")+'<div class="navbottom"><strong>DEMO · '+C.version+'</strong><br>Dane fikcyjne, zapis w przeglądarce.<br>Brak kont i połączenia z iTech.</div>';
 $("top").innerHTML='<div class="topleft">'+btn("☰","menu",'aria-label="Otwórz menu"',"outline icon hamburger")+'<div class="topcrumb">RKF MGMT OS / <strong>'+esc(pageName(V.page))+'</strong></div></div><div class="topright"><div class="today">'+esc(new Date().toLocaleDateString(locale(),{weekday:"long",day:"numeric",month:"long"}))+'</div><span class="demo">● DANE DEMO</span><form id="globalSearch" class="searchtop"><span aria-hidden="true">⌕</span><input name="search" type="search" aria-label="Wyszukaj tematy" placeholder="Szukaj tematów" value="'+esc(V.query)+'"></form>'+btn("?","help",'aria-label="Pomoc"',"outline icon")+'<div class="lang-switch" aria-label="Język"><button data-action="setLang" data-id="pl" aria-pressed="'+(S.language!=="en")+'">PL</button><button data-action="setLang" data-id="en" aria-pressed="'+(S.language==="en")+'">EN</button></div>'+switcher()+'</div>';
}
function go(k,keep=false){if(!sideGroups.flatMap(x=>x[1]).some(x=>x[0]===k))return;V.page=k;if(!keep){V.query="";V.scope="all";V.status="all";V.mode="list";}document.body.classList.remove("nav-open");$("nav")?.classList.remove("open");document.querySelector(".tabscrim")?.classList.remove("open");render();window.scrollTo({top:0,behavior:"instant"});}
function render(){clearGanttPrint();const raw=S.items,labels=S.labels;S.labels=publicLabels(raw);S.items=raw.map(x=>publicItem(x));try{nav();const views={dashboard,day,requests:()=>itemsView("request"),tasks:()=>itemsView("task"),parking:parkingView,timeline,strategy,decisions,map:dependencyMap,analytics,knowledge,review,requirements,help};$("content").innerHTML=(views[V.page]||dashboard)();if(!storageOk)$("content").insertAdjacentHTML("afterbegin",'<div class="approval">Zapis lokalny niedostępny lub uszkodzony. Dane tej sesji mogą zniknąć po odświeżeniu.</div>');applyLocale();if(S.items.some(x=>x.confidential)&&["dashboard","decisions","analytics","review"].includes(V.page)){$("content").insertAdjacentHTML("beforeend",'<p class="fine secret-report-note">Szczegóły poufne, w tym koszty i RBG, pominięto w widokach i eksportach.</p>');translateTree($("content"));}}finally{S.items=raw;S.labels=labels;}}
function teamSelect(){return '<select class="control" data-filter="team" aria-label="Zespół">'+opt([["all","Wszystkie zespoły"],...C.teams],V.team)+'</select>';}
function row(x,end=""){return '<div class="itemrow" role="button" tabindex="0" data-open="'+esc(x.id)+'"><span class="dot '+status(x)[1]+'"></span><div class="rowmain"><strong>'+esc(x.title)+'</strong><div class="fine">'+esc(x.id)+' · '+esc(nameOf(x.owner))+' · '+esc(x.team)+'</div></div><div class="rowend">'+(end||st(x))+'</div></div>';}
function rows(list,fn){return list.length?list.map(x=>row(x,fn?fn(x):"")).join(""):empty("Brak tematów w tym widoku");}
function dashboard(){
 let xs=S.items.filter(wanted),a=xs.filter(active),bs=a.filter(x=>x.status==="blocked"),pending=a.filter(x=>x.kind==="request"&&x.status==="new"),exp=bs.map(exposure).filter(x=>x!==null),total=exp.reduce((p,x)=>p+x,0),today=a.filter(x=>x.due&&x.due<=iso()),g=S.goals.find(x=>x.type==="company"),gp=g?goalProgress(g.id):null;
 let hero='<div class="hero"><div><div class="eyebrow">Operational workspace</div><h2>Zarządzaj przez wyjątki.</h2><p>Priorytety, odpowiedzialność, decyzje i wpływ na strategię w jednym miejscu.</p></div>'+btn("+ Nowy temat","new",attr("kind","task"),"")+'</div>';
 let kpis='<div class="grid grid4">'+metric("Aktywne tematy",a.length,a.filter(x=>x.status==="in_progress").length+" w realizacji")+metric("Requesty do przyjęcia",pending.length,"Oczekujące na reakcję","warn")+metric("Blokady",bs.length,"Tematy z zarejestrowaną blokadą","alert")+metric("Szacowany koszt blokad",exp.length?money(total):"—",exp.length+" z "+bs.length+" z wyceną","alert")+'</div>';
 let ex=card("Wymaga decyzji",rows([...bs].sort((a,b)=>(exposure(b)||0)-(exposure(a)||0)).slice(0,5),x=>'<strong style="color:var(--red)">'+esc(exposure(x)===null?blockedDays(x)+" dni":money(exposure(x)))+'</strong><span class="fine">'+blockedDays(x)+' dni blokady</span>'),'<button class="linkbtn" '+route("decisions")+'>Decision Center →</button>');
 let pr=card("Perspektywa strategiczna",g?'<div class="fine">CEL FIRMY</div><h3>'+esc(g.title)+'</h3><div class="flex between" style="margin:12px 0 7px"><span class="small">Ważone zaawansowanie</span><strong style="font-size:23px;color:var(--blue)">'+(gp.valid?fmtNum(gp.progress,1)+"%":"—")+'</strong></div>'+pp(gp.progress)+(gp.valid?"":'<p class="fine">Wagi nie kompletne; wynik częściowy.</p>')+'<div class="statgrid section"><div class="mini-stat"><span class="fine">KPI bieżący</span><strong>'+esc(fmtNum(g.current,1))+' '+esc(g.unit)+'</strong></div><div class="mini-stat"><span class="fine">KPI cel</span><strong>'+esc(fmtNum(g.target,1))+' '+esc(g.unit)+'</strong></div></div>':empty("Dodaj cel firmy"),'<button class="linkbtn" '+route("strategy")+'>Strategia →</button>');
 let activity=xs.flatMap(x=>(x.events||[]).map(e=>({...e,id:x.id,title:x.title}))).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,5);
 return head("Centrum dowodzenia","Przegląd sytuacji na podstawie bieżącego rejestru.",teamSelect())+hero+kpis+'<div class="grid gridwide section">'+ex+pr+'</div><div class="grid grid2 section">'+card("Na dziś i po terminie",rows(today.slice(0,6),x=>dueText(x)),'<button class="linkbtn" '+route("day")+'>My Day →</button>')+card("Ostatnia aktywność",activity.length?activity.map(e=>'<div class="itemrow" data-open="'+esc(e.id)+'" role="button" tabindex="0"><span class="dot"></span><div class="rowmain"><strong>'+esc((e.actor&&e.type!=="unblock"?nameOf(e.actor)+" · ":"")+e.text)+'</strong><span class="fine">'+esc(e.id)+" · "+esc(e.title)+'</span></div><div class="fine">'+fmtDate(e.at)+'</div></div>').join(""):empty())+'</div>';
}
const planParent=id=>item(id)||goal(id);
const planActions=x=>Array.isArray(x?.actionPlan)?x.actionPlan:[];
const planActive=a=>a.status!=="done";
const planStatus=a=>a.status==="done"?["Zakończone","green"]:a.status==="in_progress"?["W realizacji","blue"]:["Do wykonania","gray"];
const planSummary=x=>{const list=planActions(x);return {total:list.length,done:list.filter(a=>a.status==="done").length,progress:list.length?Math.round(list.reduce((n,a)=>n+cap(a.progress),0)/list.length):0};};
const canAssignAction=(parent,a)=>!a||a.createdBy===me().id||parent.owner===me().id;
const canUpdateAction=(parent,a)=>canAssignAction(parent,a)||a.assignee===me().id;
function planBadge(x){const t=planSummary(x);return t.total?'<span class="ap-chip" title="Action Plan – zakończone działania">AP '+t.done+'/'+t.total+'</span>':"";}
function allPlanActions(){return [...S.items.filter(x=>!parked(x)),...S.goals].flatMap(parent=>planActions(parent).map(a=>({parent,a})));}
function orderPlanActions(rows){return [...rows].sort((a,b)=>Number(!planActive(a.a))-Number(!planActive(b.a))||(a.a.due||"9999").localeCompare(b.a.due||"9999")||a.a.id.localeCompare(b.a.id));}
function apAttrs(parent,a,context){return attr("parent",parent.id)+" "+attr("id",a.id)+" "+attr("context",context);}
function apRow(parent,a,context="parent"){
 const masked=parent.confidential&&!itemSecretOpen(parent);if(masked)a=publicAction(a);const due=a.due?fmtDate(a.due):"—",over=planActive(a)&&a.due<iso(),personInfo=context==="parent"||a.assignee!==me().id?nameOf(a.assignee)+" · "+(person(a.assignee)?.team||""):nameOf(a.createdBy),p=cap(a.progress);
 return '<div class="ap-row" data-ap-id="'+esc(a.id)+'"><div class="ap-row-main"><div class="fine ap-meta">'+esc(a.id)+' · '+esc(personInfo)+'</div><button class="ap-title" data-action="apOpen" '+apAttrs(parent,a,context)+' data-no-i18n>'+esc(a.title)+'</button>'+(context==="day"?'<div class="fine ap-source"><span>Temat nadrzędny</span> · <button class="linkbtn" data-action="apParent" '+attr("id",parent.id)+' data-no-i18n>'+esc(parent.id+" · "+(masked?confidentialTitle():parent.title))+'</button></div>':"")+(a.result?'<div class="ap-result" data-no-i18n>'+esc(a.result)+'</div>':"")+evidenceLinks(a.evidence)+'<div class="ap-row-progress">'+pp(p)+'<span>'+p+'%</span></div></div><div class="ap-row-side">'+pill(...planStatus(a))+'<span class="fine '+(over?"duedanger":"")+'">'+esc(due)+'</span>'+(!masked&&canUpdateAction(parent,a)&&planActive(a)?'<div class="ap-row-buttons">'+(a.status==="new"?btn("Rozpocznij","apStart",apAttrs(parent,a,context),"outline small"):"")+btn("Zakończ","apFinish",apAttrs(parent,a,context),"outline small")+'</div>':"")+'</div></div>';
}
function actionPlanPanel(parent){
 const t=planSummary(parent),list=orderPlanActions(planActions(parent).map(a=>({parent,a})));
 return '<section id="actionPlanPanel" class="ap-panel section"><div class="ap-head"><div><h3>Action Plan</h3><span class="fine">Działania wspierające, odrębne od postępu tematu.</span></div>'+btn("+ Działanie","apNew",attr("parent",parent.id)+" "+attr("context","parent"),"")+'</div>'+(t.total?'<div class="ap-summary"><div class="ap-summary-count"><b>'+t.done+' / '+t.total+'</b><span>Ukończone działania</span></div><div class="ap-summary-progress"><div class="flex between"><span class="fine">Postęp Action Plan</span><strong>'+t.progress+'%</strong></div>'+pp(t.progress)+'</div></div><div class="ap-rows">'+list.map(({parent,a})=>apRow(parent,a)).join("")+'</div>':empty("Brak działań. Dodaj krótkie zadanie i zaproś osobę do współpracy."))+'</section>';
}
function showPlanContext(parent,scroll=true){
 if(parent.kind){showItem(parent.id);if(scroll)requestAnimationFrameSafe(()=>$("actionPlanPanel")?.scrollIntoView?.({block:"start"}));}
 else{V.modal={type:"actionPlan",id:parent.id};modal("Action Plan",'<div class="fine">'+esc(parent.id)+" · "+esc(C.goals[parent.type]||"")+'</div><h3 data-no-i18n>'+esc(parent.title)+'</h3>'+actionPlanPanel(parent),btn("Zamknij","close","","outline"));}
}
function requestAnimationFrameSafe(fn){if(typeof requestAnimationFrame==="function")requestAnimationFrame(fn);else fn();}
function myActionPlanSection(mineRows,sentRows){
 const open=orderPlanActions(mineRows.filter(({a})=>planActive(a))),done=orderPlanActions(mineRows.filter(({a})=>!planActive(a))),sent=orderPlanActions(sentRows);
 return '<section class="card section ap-myday"><div class="panelhead"><h2>Action Plan · Moje działania</h2>'+pill(String(open.length),"blue")+'</div>'+(open.length?'<div class="ap-rows">'+open.map(({parent,a})=>apRow(parent,a,"day")).join("")+'</div>':empty("Nie masz otwartych działań w Action Plan."))+(done.length?'<details class="ap-fold"><summary><span>Zakończone działania</span> ('+done.length+')</summary>'+done.map(({parent,a})=>apRow(parent,a,"day")).join("")+'</details>':"")+(sent.length?'<details class="ap-fold"><summary><span>Działania zlecone innym</span> ('+sent.length+')</summary>'+sent.map(({parent,a})=>apRow(parent,a,"day")).join("")+'</details>':"")+'</section>';
}
function apAssigneeOptions(selected){
 return '<option value="" '+(!selected?"selected":"")+' disabled>Wybierz osobę…</option>'+C.teams.map(team=>'<optgroup label="'+esc(team)+'">'+members(team).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?"selected":"")+'>'+esc(p.name+" · "+p.title)+'</option>').join("")+'</optgroup>').join("");
}
function actionForm(parentId,actionId="",context="parent",finish=false){
 const parent=planParent(parentId);if(!parent||parked(parent))return;
 const a=actionId?planActions(parent).find(a=>a.id===actionId):null;if(actionId&&!a)return;if(parent.confidential){if(a&&!actionSecretOpen(parent,a))return showMaskedAction(parent,a,context);if(!a&&!itemSecretOpen(parent))return showMaskedItem(parent);}else V.secret=null;
 const manage=canAssignAction(parent,a),update=!a||canUpdateAction(parent,a),editable=update?"" :"readonly disabled";
 const defaultDate=parent.due&&parent.due>=iso()&&parent.due<iso(7)?parent.due:iso(7);
 const f=a||{title:"",assignee:"",due:defaultDate,status:"new",progress:0,result:""};
 V.modal={type:"action",parentId,actionId,context};
 const names='<label class="full">Działanie *<input name="title" maxlength="160" required placeholder="Co konkretnie należy zrobić?" value="'+esc(f.title)+'" '+(manage?"":"readonly")+'></label><label>Wykonawca *<select name="assignee" required '+(manage?"":"disabled")+'>'+apAssigneeOptions(f.assignee)+'</select></label>'+inputLabel("Termin","due",f.due,"date","required "+(manage?"":"readonly"));
 const resultFields=a?selectLabel("Status","status",[["new","Do wykonania"],["in_progress","W realizacji"],["done","Zakończone"]],finish?"done":f.status).replace('<select name="status">','<select name="status" '+(update?"":"disabled")+'>')+inputLabel("Postęp (%)","progress",finish?100:cap(f.progress),"number",'min="0" max="100" step="1" required '+editable)+'<label class="full">Rezultat działania<textarea name="result" maxlength="2000" '+editable+' placeholder="Krótko opisz efekt lub dowód wykonania">'+esc(f.result||"")+'</textarea><div class="fieldnote">Rezultat jest wymagany przy zakończeniu.</div></label>':"";
 const history=a?'<details class="ap-fold"><summary><span>Historia działania</span> ('+(a.events||[]).length+')</summary><div class="audit ap-history">'+(a.events||[]).slice().reverse().map(e=>'<p><strong>'+esc(nameOf(e.actor))+' · '+esc(e.label||"Zapisano działanie")+'</strong><small>'+esc(new Date(e.at).toLocaleString(locale()))+'</small>'+(e.details?'<div class="fine" data-no-i18n>'+esc(e.details)+'</div>':"")+'</p>').join("")+'</div></details>':"";
 const foot=btn(context==="day"?"Anuluj":"Wróć do Action Plan","apBack","","outline")+(update?'<button type="submit" form="apForm" class="btn">'+(a?"Zapisz działanie":"Zaproś do działania")+'</button>':"");
 modal(a?"Działanie Action Plan":"Nowe działanie",'<div class="ap-parent"><span class="fine">Temat nadrzędny</span><button class="linkbtn" data-action="apParent" '+attr("id",parent.id)+' data-no-i18n>'+esc(parent.id+" · "+(parent.confidential&&!itemSecretOpen(parent)?confidentialTitle():parent.title))+'</button>'+(parent.owner?'<div class="fine"><span>Właściciel tematu</span>: '+esc(nameOf(parent.owner))+'</div>':"")+'</div><form id="apForm" class="formgrid">'+names+resultFields+'<label class="full">Linki do materiałów (opcjonalnie)<textarea name="evidence" maxlength="2000" '+editable+' placeholder="https://...">'+esc(f.evidence||"")+'</textarea></label>'+evidenceLinks(f.evidence)+'<div id="formError" class="error full" role="alert"></div></form>'+(a?'<p class="fine"><span>Zlecił</span>: '+esc(nameOf(a.createdBy))+' · '+esc(fmtDate(a.createdAt))+'</p>'+history:'<p class="fine">Działanie pojawi się w My Day wykonawcy. Odpowiedzialność za temat nadrzędny nie zmieni się.</p>'),foot);
}
function apEvent(parent,a,label,details,changes={}){
 const entry={at:now(),actor:me().id,label,details,changes};
 (a.events||(a.events=[])).push(entry);
 (parent.events||(parent.events=[])).push({at:entry.at,actor:entry.actor,type:"actionPlan",actionId:a.id,text:"Action Plan · "+label+" · "+a.id+" · "+a.title+(details?" · "+details:"")});
}
function finishActionContext(parent,context){persist();render();if(context==="day"){closeModal();}else showPlanContext(parent);}
function saveAction(f){
 const m=V.modal,parent=planParent(m?.parentId);if(!parent)return;
 const old=m.actionId?planActions(parent).find(a=>a.id===m.actionId):null;
 if(m.actionId&&!old||old&&!canUpdateAction(parent,old))return;if(parent.confidential&&!(old?actionSecretOpen(parent,old):itemSecretOpen(parent)))return old?showMaskedAction(parent,old,m.context):showMaskedItem(parent);
 const data=new FormData(f),read=k=>String(data.get(k)||"").trim(),manage=canAssignAction(parent,old),err=$("formError");
 const title=manage?read("title"):old.title,assignee=manage?read("assignee"):old.assignee,due=manage?read("due"):old.due;
 if(!title||!person(assignee)||!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(parseDay(due))){err.textContent="Wpisz działanie, wybierz wykonawcę i termin.";return;}
 let status=old?read("status"):"new",progress=old?num(read("progress")):0,result=old?read("result"):"";
 if(!["new","in_progress","done"].includes(status)||progress===null||progress<0||progress>100){err.textContent="Sprawdź status i postęp działania.";return;}
 if(status==="done"||progress===100){status="done";progress=100;if(!result){err.textContent="Opisz rezultat przed zakończeniem działania.";return;}}
 else if(status==="in_progress"||progress>0)status="in_progress";else{status="new";progress=0;}
 const payload={title,assignee,due,status,progress,result,evidence:read("evidence")};
 if(old){
  const changes={};for(const k of Object.keys(payload))if(payload[k]!==old[k])changes[k]={from:old[k],to:payload[k]};
  if(Object.keys(changes).length){let details=Object.entries(changes).map(([k,v])=>({title:"Działanie",assignee:"Wykonawca",due:"Termin",status:"Status",progress:"Postęp",result:"Rezultat",evidence:"Linki do materiałów"}[k]+": "+(k==="assignee"?nameOf(v.from)+" → "+nameOf(v.to):k==="status"?planStatus({status:v.from})[0]+" → "+planStatus({status:v.to})[0]:String(v.from??"—")+" → "+String(v.to??"—")))).join(" · ");const before=old.status;Object.assign(old,payload,{updatedAt:now()});if(status==="done"&&before!=="done")old.completedAt=now();if(status!=="done")old.completedAt=null;apEvent(parent,old,status==="done"&&before!=="done"?"Zakończono działanie":before==="done"&&status!=="done"?"Ponownie otwarto działanie":changes.assignee?"Zmieniono wykonawcę":"Zaktualizowano działanie",details,changes);}
 }else{
  const next=1+Math.max(0,...planActions(parent).map(a=>Number(a.id.split("-").at(-1))||0)),a={...payload,id:"AP-"+parent.id+"-"+String(next).padStart(2,"0"),createdBy:me().id,createdAt:now(),updatedAt:now(),completedAt:null,events:[]};
  (parent.actionPlan||(parent.actionPlan=[])).push(a);apEvent(parent,a,"Zlecono działanie",nameOf(a.assignee)+" · "+a.due,{assignee:{from:null,to:a.assignee},due:{from:null,to:a.due}});
 }
 finishActionContext(parent,m.context);toast(old?"Zapisano działanie":"Zaproszono do współpracy");
}
function startAction(parentId,actionId,context){
 const parent=planParent(parentId),a=planActions(parent).find(a=>a.id===actionId);if(!a||!canUpdateAction(parent,a)||a.status!=="new")return;if(parent.confidential&&!actionSecretOpen(parent,a))return showMaskedAction(parent,a,context);
 a.status="in_progress";a.updatedAt=now();apEvent(parent,a,"Rozpoczęto działanie","",{status:{from:"new",to:"in_progress"}});finishActionContext(parent,context);toast("Rozpoczęto działanie");
}
function day(){
 const a=S.items.filter(mine).filter(active),due=a.filter(x=>x.due===iso()),over=a.filter(x=>x.due&&x.due<iso()),rq=a.filter(x=>x.kind==="request"&&x.status==="new"),wait=a.filter(x=>x.status==="blocked"||waiting(x).length),dec=a.filter(x=>x.kind==="decision"||x.status==="review"||x.escalatedTo===me().id);
 const all=allPlanActions(),myAP=all.filter(({a})=>a.assignee===me().id),myOpenAP=myAP.filter(({a})=>planActive(a)),sentAP=all.filter(({a})=>a.createdBy===me().id&&a.assignee!==me().id),apToday=myOpenAP.filter(({a})=>a.due===iso()),apOver=myOpenAP.filter(({a})=>a.due&&a.due<iso());
 return head("My Day","Moje tematy, eskalacje i wyniki do potwierdzenia.",btn("+ Zadanie","new",attr("kind","task"),""))+personCard()+'<div class="grid grid4">'+metric("Dzisiaj",due.length+apToday.length,"Z terminem dziś")+metric("Po terminie",over.length+apOver.length,"Wymaga uwagi","alert")+metric("Requesty nowe",rq.length,"Do przyjęcia","warn")+metric("Oczekuje",wait.length,"Blokada lub zależność")+'</div><div class="flex section"><button class="btn outline" data-route="parking">Parking · '+S.items.filter(x=>parked(x)&&x.owner===me().id).length+'</button></div>'+decisionQueue(S.items,true)+myActionPlanSection(myAP,sentAP)+'<div class="grid grid2 section">'+card("Eskalacje do mnie",rows(a.filter(x=>x.escalatedTo===me().id)))+card("Moje aktywne tematy",rows(a.filter(x=>x.owner===me().id)))+card("Do wykonania dzisiaj",(due.length?rows(due,x=>st(x)):"")+apToday.map(({parent,a})=>apRow(parent,a,"day")).join("")+(!due.length&&!apToday.length?empty():""))+card("Przeterminowane",(over.length?rows(over,x=>dueText(x)):"")+apOver.map(({parent,a})=>apRow(parent,a,"day")).join("")+(!over.length&&!apOver.length?empty():""))+card("Otrzymane requesty",rows(rq))+card("Oczekujące na innych",rows(wait,x=>pill(x.status==="blocked"?"Blokada":"Zależność","amber")))+card("Decyzje i potwierdzenia",rows(dec))+card("Nadchodzące",rows(a.filter(x=>x.due&&x.due>iso()).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,8),x=>dueText(x)))+'</div>';
}
function filterItems(kind){return S.items.filter(x=>!parked(x)||V.status==="parked"||!!V.query).filter(wanted).filter(x=>V.scope==="all"||(V.scope==="mine"?mine(x):x.author===me().id)).filter(x=>kind==="all"||x.kind===kind).filter(x=>V.status==="all"||x.status===V.status).filter(x=>!V.query||[x.title,x.description,x.result,x.id,x.team,x.source,nameOf(x.owner),nameOf(x.author),...(x.labels||[])].join(" ").toLowerCase().includes(V.query.toLowerCase()));}
function itemsView(kind){
 let xs=filterItems(kind==="task"?"all":kind);if(kind==="request"&&V.mode==="board")xs=xs.filter(x=>!parked(x)&&flowIncludes(x));const title=kind==="request"?"Request Center":"Zadania i tematy",sub=kind==="request"?"Przyjmuj, uzgadniaj i śledź prośby między zespołami.":"Jeden rejestr działań, decyzji, pomysłów i requestów.";
 return head(title,sub,btn(kind==="request"?"+ Request":"+ Nowy temat","new",attr("kind",kind),""))+'<div class="toolbar">'+teamSelect()+'<select class="control" data-filter="scope" aria-label="Perspektywa">'+opt([["all","Wszyscy"],["mine","Przypisane do mnie"],["sent","Zgłoszone przeze mnie"]],V.scope)+'</select><select class="control" data-filter="status" aria-label="Status">'+opt([["all","Wszystkie statusy"],...Object.entries(C.statuses).map(([v,o])=>[v,o[0]])],V.status)+'</select><input class="control" type="search" data-filter="query" placeholder="Filtruj tytuł, etykietę…" value="'+esc(V.query)+'"><div class="seg">'+['list','board'].map(m=>'<button class="'+(V.mode===m?'active':'')+'" data-action="mode" data-mode="'+m+'">'+(m==="list"?"Lista":"Kanban")+'</button>').join("")+'</div><span class="fine right">'+xs.length+' tematów</span></div>'+(V.mode==="board"?(kind==="request"?requestBoard(xs):board(xs)):itemsTable(xs));
}
function itemsTable(xs){return xs.length?'<div class="tablewrap"><table><thead><tr><th>Temat</th><th>Status</th><th>Odpowiedzialność</th><th>Priorytet</th><th>Termin</th><th>Postęp</th><th>RBG*</th></tr></thead><tbody>'+xs.map(x=>'<tr data-id="'+esc(x.id)+'" data-open="'+esc(x.id)+'" tabindex="0"><td><strong>'+esc(x.title)+'</strong><span class="fine">'+esc(x.id)+' · '+esc(labelOf(x))+'</span><div>'+tags(x)+'</div></td><td>'+st(x)+(waiting(x).length?'<div class="fine" style="margin-top:5px">Oczekuje na zależność</div>':"")+'</td><td><b>'+esc(nameOf(x.owner))+'</b><div class="fine">'+esc(x.team+" · "+x.role)+'</div></td><td>'+pill(x.priority,x.priority==="Krytyczny"?"red":x.priority==="Wysoki"?"amber":"gray")+'</td><td>'+dueText(x)+'</td><td><strong>'+cap(x.progress)+'%</strong>'+pp(x.progress)+planBadge(x)+'</td><td>'+fmtNum(estimate(x),1)+'</td></tr>').join("")+'</tbody></table></div><p class="fine">* Oszacowanie demonstracyjne według kategorii, nie ewidencja faktycznego czasu pracy.</p>':empty("Nie znaleziono tematów");
}
const kanbanStatusColumns=()=>Object.entries(C.statuses).filter(([id])=>id!=="parked").map(([id,[title,color]])=>({id,title,color}));
function kanbanState(){
 if(!S.kanban)S.kanban={flows:[],orders:{},selected:"status"};
 return S.kanban;
}
function currentFlow(){const k=kanbanState();return k.flows.find(f=>f.id===k.selected)||null;}
function flowIncludes(x,f=currentFlow()){return !f?.label||(x.labels||[]).includes(f.label);}
function workflowLabelOptions(label){const values=[...new Set([...publicLabels(),...S.items.filter(x=>!x.confidential).flatMap(x=>x.labels||[]),...(label?[label]:[])])];return opt([["","Wszystkie etykiety"]],label||"")+values.map(v=>'<option data-no-i18n value="'+esc(v)+'" '+(v===label?"selected":"")+'>'+esc(v)+'</option>').join("");}
function activeFlowKey(){return currentFlow()?.id||"status";}
function flowColumns(){return currentFlow()?.columns||kanbanStatusColumns();}
function cardLane(x,f=currentFlow()){return f?f.columns.find(c=>c.id===f.placements[x.id])?.id||"inbox":x.status;}
function kanbanOrder(xs,key,lane){
 const order=kanbanState().orders[key]?.[lane]||[],index=new Map(order.map((id,i)=>[id,i]));
 return [...xs].sort((a,b)=>(index.get(a.id)??1e9)-(index.get(b.id)??1e9));
}
function placeOrder(x,key,lane,before){
 const k=kanbanState(),f=currentFlow();
 k.orders[key]||={};
 const rows=kanbanOrder(S.items.filter(t=>t.kind==="request"&&cardLane(t,f)===lane&&t.id!==x.id),key,lane).map(t=>t.id);
 const i=rows.indexOf(before);rows.splice(i<0?rows.length:i,0,x.id);k.orders[key][lane]=rows;
}
function statusMoveOp(x,to){
 const from=x.status;
 if(from===to)return "";
 if(from==="new"){if(to==="accepted")return"accept";if(to==="rejected")return"reject";}
 if(from==="accepted"&&to==="in_progress")return"start";
 if(["accepted","in_progress"].includes(from)){
  if(to==="blocked")return"block";
  if(to===(x.confirmClose?"review":"done"))return"finish";
 }
 if(from==="blocked"&&to==="in_progress"&&holdsBlock(x))return"unblock";
 if(from==="review"&&to==="done")return"confirm";
 if(["review","done"].includes(from)&&to==="in_progress")return"reopen";
 if(from==="rejected"&&to==="new")return"reopen";
 return null;
}
function requestBoard(xs){
 const k=kanbanState(),f=currentFlow(),key=activeFlowKey(),columns=flowColumns();xs=xs.filter(x=>flowIncludes(x,f));
 const toolbar='<div class="kbtop"><label class="kbflow">'+esc("Przebieg")+'<select class="control" data-filter="kanbanFlow" aria-label="Przebieg Kanban">'+opt([["status","Status realizacji"]],key)+k.flows.map(q=>'<option data-no-i18n value="'+esc(q.id)+'" '+(q.id===key?"selected":"")+'>'+esc(q.title)+'</option>').join("")+'</select></label>'+btn("Zarządzaj przebiegami","flows","","outline small")+(f?btn("+ Kolumna","addLane","","outline small"):"")+(f?.label?'<div class="kb-label-scope"><span>Etykieta</span> <b data-no-i18n>'+esc(f.label)+'</b></div>':"")+'<div class="fine kbhelp">'+(f?"Własne etapy organizacyjne · status realizacji pozostaje niezależny.":"Przeciągnij karty, aby zmienić status zgodnie z regułami procesu.")+'</div></div>';
 return toolbar+'<div class="kanban request-kanban" aria-label="Tablica Kanban">'+columns.map(c=>{
  const arr=kanbanOrder(xs.filter(x=>cardLane(x,f)===c.id),key,c.id);
  return '<section class="lane kb-lane" data-lane="'+esc(c.id)+'" aria-label="'+esc(c.title)+'"><h3><span class="kb-lane-title" '+(f&&!c.systemLabel?'data-no-i18n':"")+'>'+(!f?'<span class="dot '+esc(c.color)+'"></span>':"")+esc(c.title)+'</span><span class="pill gray">'+arr.length+'</span></h3><div class="kb-stack">'+arr.map(x=>'<article draggable="true" class="taskcard kb-card" data-card="'+esc(x.id)+'" data-open="'+esc(x.id)+'" role="group" aria-label="'+esc(x.title)+'"><div class="flex between"><span class="fine">'+esc(x.id)+'</span>'+pill(x.priority,x.priority==="Krytyczny"?"red":"gray")+'</div><button class="kb-title" data-no-i18n data-open="'+esc(x.id)+'">'+esc(x.title)+'</button><div class="kb-owner"><span class="portrait tone'+(C.teams.indexOf(person(x.owner)?.team)%7)+'">'+esc(nameOf(x.owner).split(" ").map(w=>w[0]).join(""))+'</span><span>'+esc(nameOf(x.owner))+'<small>'+esc(x.team)+'</small></span></div>'+(x.status==="blocked"?'<div class="fine kb-block">Blokada u: '+esc(nameOf(blockHolder(x)))+'</div>':"")+'<div class="fine">'+dueText(x)+'</div>'+pp(x.progress)+'<div class="flex between"><span class="fine">'+cap(x.progress)+'%</span>'+st(x)+'</div><div>'+planBadge(x)+tags(x)+'</div><button class="kb-move" data-action="moveCard" data-id="'+esc(x.id)+'">Przenieś do… <span aria-hidden="true">↗</span></button></article>').join("")+(arr.length?"":'<div class="kb-empty">Upuść kartę tutaj</div>')+'</div></section>';
 }).join("")+'</div>';
}
function flowManager(){
 const k=kanbanState(),f=currentFlow();
 V.modal={type:"flows"};
 const rows=k.flows.map(q=>'<div class="kb-config-row"><button class="btn '+(q===f?"secondary":"outline")+'" data-action="chooseFlow" data-no-i18n data-id="'+esc(q.id)+'">'+esc(q.title)+'</button>'+btn("Zmień nazwę","renameFlow",attr("id",q.id),"outline small")+'</div>').join("");
 const columns=f?'<div class="kb-label-config"><label>Etykieta przebiegu<select class="control" data-filter="kanbanFlowLabel" aria-label="Etykieta przebiegu">'+workflowLabelOptions(f.label)+'</select></label><p class="fine">Tematy z tą etykietą pojawiają się w przebiegu automatycznie. Przeniesienie karty nie zmienia statusu ani etykiety.</p></div><h3 class="section">Kolumny przebiegu</h3>'+f.columns.map((c,i)=>'<div class="kb-config-row"><strong '+(!c.systemLabel?"data-no-i18n":"")+'>'+esc(c.title)+'</strong><div class="flex">'+(i?btn("↑","laneUp",attr("id",c.id),'outline small'):"")+(i<f.columns.length-1?btn("↓","laneDown",attr("id",c.id),'outline small'):"")+btn("Zmień nazwę","renameLane",attr("id",c.id),'outline small')+(c.id!=="inbox"&&S.items.every(x=>f.placements[x.id]!==c.id)?btn("Usuń pustą kolumnę","removeLane",attr("id",c.id),"outline small"):"")+'</div></div>').join("")+btn("+ Kolumna","addLane","","outline small"):"";
 modal("Zarządzaj przebiegami",'<p class="small">Przebieg systemowy odzwierciedla status. Własny przebieg pozwala uporządkować te same requesty w dodatkowych kolumnach. Zmiany są zapisywane lokalnie.</p><div class="kb-config-row">'+btn("Status realizacji","chooseFlow",attr("id","status"),f?"outline":"secondary")+'</div>'+rows+btn("+ Nowy przebieg","newFlow","","")+columns,btn("Gotowe","close","",""));
}
function flowForm(action,id){
 const f=currentFlow(),q=kanbanState().flows.find(x=>x.id===id),c=f?.columns.find(x=>x.id===id);
 V.modal={type:"flowform",action,id};
 let title=action==="newFlow"?"Nowy przebieg":action==="addLane"?"Nowa kolumna":"Zmień nazwę";
 modal(title,'<form id="flowForm" class="formgrid"><label class="full">Nazwa *<input name="name" required maxlength="45" value="'+esc(q?.title||c?.title||"")+'"></label>'+(action==="newFlow"?'<label class="full">Etykieta przebiegu<select name="flowLabel">'+workflowLabelOptions("")+'</select></label>':"")+'<div class="error full" id="formError"></div></form>',btn("Anuluj","flows","","outline")+'<button type="submit" form="flowForm" class="btn">Zapisz</button>');
}
function saveFlow(form){
 const name=String(new FormData(form).get("name")||"").trim(),m=V.modal,k=kanbanState(),f=currentFlow();
 if(!name)return;
 const uid=()=>"kb-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
 if(m.action==="newFlow"){
  if(k.flows.some(q=>q.title.toLowerCase()===name.toLowerCase())){$("formError").textContent="Przebieg o tej nazwie już istnieje.";return;}
  const q={id:uid(),title:name,label:String(new FormData(form).get("flowLabel")||""),columns:[{id:"inbox",title:"Do uporządkowania",systemLabel:true},{id:uid(),title:"Do uzgodnienia",systemLabel:true},{id:uid(),title:"Do obserwacji",systemLabel:true}],placements:{}};
  k.flows.push(q);k.selected=q.id;
 }else if(m.action==="renameFlow"){const q=k.flows.find(q=>q.id===m.id);if(q)q.title=name}
 else if(f){
  if(f.columns.some(c=>c.id!==m.id&&c.title.toLowerCase()===name.toLowerCase())){$("formError").textContent="Kolumna o tej nazwie już istnieje.";return;}
  if(m.action==="addLane")f.columns.push({id:uid(),title:name});
  if(m.action==="renameLane"){const c=f.columns.find(c=>c.id===m.id);if(c){c.title=name;c.systemLabel=false}}
 }
 persist();render();flowManager();
}
function moveCardForm(id){
 const x=item(id);if(!x)return;if(x.confidential&&!itemSecretOpen(x))return showMaskedItem(x);
 const f=currentFlow(),from=cardLane(x,f),columns=flowColumns();
 V.modal={type:"kanbanMove",id};
 modal("Przenieś kartę",'<p class="small">'+esc(x.id+" · "+x.title)+'</p><div class="kb-destinations">'+columns.map(c=>{
  const here=c.id===from,allowed=f||statusMoveOp(x,c.id);
  return '<button class="btn outline" data-action="moveTo" data-id="'+esc(x.id)+'" data-dest="'+esc(c.id)+'" '+(here||!allowed?"disabled":"")+'>'+'<span '+(f&&!c.systemLabel?'data-no-i18n':'')+'>'+esc(c.title)+'</span>'+(here?' · <span>aktualna</span>':'')+'</button>';
 }).join("")+'</div>'+(f?"":'<p class="fine">Dostępne są wyłącznie przejścia zgodne z aktualnym statusem i odpowiedzialnością.</p>'),btn("Anuluj","close","","outline"));
}
function moveKanban(id,to,before=null){
 const x=item(id),f=currentFlow(),key=activeFlowKey(),columns=flowColumns();if(!x||parked(x)||x.kind!=="request"||!flowIncludes(x,f)||!columns.some(c=>c.id===to))return;
 if(x.confidential&&!itemSecretOpen(x))return showMaskedItem(x);
 const from=cardLane(x,f);
 if(from===to){if(before===id)return;placeOrder(x,key,to,before);persist();closeModal();render();return;}
 if(f){
  const old=columns.find(c=>c.id===from)?.title,newTitle=columns.find(c=>c.id===to)?.title;
  f.placements[id]=to;placeOrder(x,key,to,before);
  log(x,"Kanban · "+f.title+": "+old+" → "+newTitle);persist();closeModal();render();toast("Przeniesiono kartę");return;
 }
 const op=statusMoveOp(x,to);
 if(!op){toast(x.status==="blocked"&&!holdsBlock(x)?"Blokadą zarządza "+nameOf(blockHolder(x)):"To przejście wymaga wcześniejszego etapu procesu.");return;}
 showTransition(id,op,{key,lane:to,before});
}
let draggedRequest=null;
function clearKanbanDrag(){draggedRequest=null;document.querySelectorAll(".kb-over,.kb-dragging,.kb-before").forEach(e=>e.classList.remove("kb-over","kb-dragging","kb-before"))}
document.addEventListener("dragstart",e=>{const c=e.target.closest?.(".kb-card");if(!c)return;draggedRequest=c.dataset.card;e.dataTransfer.setData("text/plain",draggedRequest);e.dataTransfer.effectAllowed="move";c.classList.add("kb-dragging");});
document.addEventListener("dragover",e=>{const lane=e.target.closest?.(".kb-lane");if(!lane||!draggedRequest)return;e.preventDefault();e.dataTransfer.dropEffect="move";document.querySelectorAll(".kb-over,.kb-before").forEach(el=>el.classList.remove("kb-over","kb-before"));lane.classList.add("kb-over");const card=e.target.closest(".kb-card");if(card&&card.dataset.card!==draggedRequest)card.classList.add("kb-before");});
document.addEventListener("drop",e=>{const lane=e.target.closest?.(".kb-lane");if(!lane||!draggedRequest)return;e.preventDefault();const id=draggedRequest,to=lane.dataset.lane,before=e.target.closest(".kb-card")?.dataset.card;clearKanbanDrag();moveKanban(id,to,before);});
document.addEventListener("dragend",clearKanbanDrag);

function board(xs){let groups=[...(xs.some(parked)?[["Parking",["parked"]]]:[]),["Nowe",["new"]],["Przyjęte / w realizacji",["accepted","in_progress"]],["Zablokowane",["blocked"]],["Do potwierdzenia",["review"]],["Zakończone / odrzucone",["done","rejected"]]];return '<div class="kanban">'+groups.map(([name,ss])=>{let arr=xs.filter(x=>ss.includes(x.status));return '<section class="lane"><h3>'+esc(name)+' <span class="pill gray">'+arr.length+'</span></h3>'+arr.map(x=>'<article class="taskcard" data-open="'+esc(x.id)+'" role="button" tabindex="0"><div class="flex between"><span class="fine">'+esc(x.id)+'</span>'+pill(x.priority,x.priority==="Krytyczny"?"red":"gray")+'</div><h4>'+esc(x.title)+'</h4><div class="fine">'+esc(nameOf(x.owner))+' · '+dueText(x)+'</div>'+pp(x.progress)+'<div class="flex between"><span class="fine">'+cap(x.progress)+'%</span>'+st(x)+'</div><div>'+tags(x)+'</div></article>').join("")+(arr.length?"":'<div class="empty">Brak</div>')+'</section>';}).join("")+'</div>';}
// A single organization-wide graph; display filters never truncate the impact calculation.
function timelineDependencyIndex(items=S.items){
 const byId=new Map(items.map(x=>[x.id,x])),up=new Map(),down=new Map(items.map(x=>[x.id,[]]));
 for(const x of items){const parents=[...new Set(x.depends||[])].filter(id=>byId.has(id)&&id!==x.id);up.set(x.id,parents);for(const id of parents)down.get(id).push(x.id);}
 function reachable(id,direction){const seen=new Set([id]),queue=[...(direction.get(id)||[])];while(queue.length){const next=queue.pop();if(seen.has(next))continue;seen.add(next);queue.push(...(direction.get(next)||[]));}seen.delete(id);return seen;}
 const memo=new Map();
 function depth(id,path=new Set()){if(path.has(id))return 0;if(memo.has(id))return memo.get(id);const next=new Set(path).add(id),parents=up.get(id)||[];const value=parents.length?1+Math.max(...parents.map(p=>depth(p,next))):0;memo.set(id,value);return value;}
 const stats=new Map(items.map(x=>{
  const before=reachable(x.id,up),after=reachable(x.id,down),open=[...after].filter(id=>active(byId.get(id))).length;
  return [x.id,{before,after,open,impact:active(x)?open:0,waiting:(up.get(x.id)||[]).filter(id=>byId.get(id).status!=="done").length,depth:depth(x.id)}];
 }));
 return stats;
}
function timelineDependencyMatch(x,info,filter=V.ganttDeps){
 if(filter==="related")return info.before.size+info.after.size>0;
 if(filter==="impact")return info.impact>0;
 if(filter==="waiting")return active(x)&&info.waiting>0;
 if(filter==="standalone")return !info.before.size&&!info.after.size;
 return true;
}
function timelineCompare(a,b,index,actualStart){
 const ga=V.ganttGroup==="none"?"":(a[V.ganttGroup]||""),gb=V.ganttGroup==="none"?"":(b[V.ganttGroup]||"");
 const group=ga.localeCompare(gb);if(group)return group;
 const ia=index.get(a.id),ib=index.get(b.id),date=actualStart(a).localeCompare(actualStart(b));
 if(V.ganttSort==="impact")return ib.impact-ia.impact||date||a.id.localeCompare(b.id);
 if(V.ganttSort==="network")return ia.depth-ib.depth||date||a.id.localeCompare(b.id);
 return date||a.id.localeCompare(b.id);
}
function workTimelineModel(items=S.items){
 const start=iso(-21+V.ganttShift*7),end=iso(34+V.ganttShift*7),span=56,todayPct=(parseDay(iso())-parseDay(start))/86400000/span*100;
 const actualStart=x=>x.status==="done"&&x.acceptedAt?x.acceptedAt.slice(0,10):x.start,actualEnd=x=>x.status==="done"&&x.completedAt?x.completedAt.slice(0,10):x.due;
 const index=timelineDependencyIndex(items),focus=index.get(V.ganttFocus),network=focus?new Set([V.ganttFocus,...focus.before,...focus.after]):null;
 const xs=items.filter(wanted).filter(x=>actualStart(x)&&actualEnd(x)&&parseDay(actualEnd(x))>=parseDay(start)&&parseDay(actualStart(x))<=parseDay(end)&&!["rejected","parked"].includes(x.status)).filter(x=>(!network||network.has(x.id))&&timelineDependencyMatch(x,index.get(x.id))).sort((a,b)=>timelineCompare(a,b,index,actualStart));
 return {start,end,span,todayPct,actualStart,actualEnd,index,network,xs};
}
function timeline(){
 const tabs='<div class="seg">'+[["work","Zadania"],["strategic","Strategia"]].map(([key,title])=>'<button class="'+(V.track===key?'active':'')+'" data-action="track" data-id="'+key+'">'+title+'</button>').join("")+'</div>';
 if(V.track==="strategic")return head("Team Timeline","Cele firmy, działów, inicjatywy i przypisane zadania.",tabs)+departmentSelect()+planView();
 const {start,end,span,todayPct,actualStart,actualEnd,index,network,xs}=workTimelineModel();
 const linked=S.items.filter(x=>{const d=index.get(x.id);return x.id===V.ganttFocus||d.before.size||d.after.size;}).sort((a,b)=>a.id.localeCompare(b.id));
 const dependencyControls='<div class="timeline-controls"><label>Filtr zależności<select class="control" data-filter="ganttDeps" aria-label="Filtr zależności">'+opt([["all","Wszystkie tematy"],["related","Z powiązaniami"],["impact","Wpływ na otwarte tematy"],["waiting","Oczekujące na warunki"],["standalone","Bez powiązań"]],V.ganttDeps)+'</select></label><label>Sortowanie<select class="control" data-filter="ganttSort" aria-label="Sortowanie">'+opt([["start","Data rozpoczęcia"],["impact","Największy wpływ"],["network","Kolejność zależności"]],V.ganttSort)+'</select></label><label class="net-select">Sieć tematu<select class="control" data-filter="ganttFocus" aria-label="Sieć tematu">'+opt([["all","Wszystkie sieci"]],V.ganttFocus)+linked.map(x=>'<option data-no-i18n value="'+esc(x.id)+'" '+(V.ganttFocus===x.id?"selected":"")+'>'+esc(x.id+" · "+x.title)+'</option>').join("")+'</select></label>'+(network||V.ganttDeps!=="all"||V.ganttSort!=="start"?btn("Wyczyść filtry zależności","gantt-reset-deps","","outline small"):"")+'</div>';
 let last=null,axis=Array.from({length:8},(_,i)=>'<span>'+esc(shortDate(iso(-21+V.ganttShift*7+i*7)))+'</span>').join("");
 let todayMarker=todayPct>=0&&todayPct<100?'<div class="todayline" style="left:'+todayPct+'%" title="Dzisiaj"></div>':"";
 const barRows=xs.map(x=>{
  const d=index.get(x.id),group=V.ganttGroup==="none"?"":x[V.ganttGroup],prefix=V.ganttGroup!=="none"&&group!==last?'<div class="groupbar">'+esc(V.ganttGroup==="owner"?nameOf(group):group||"Bez grupy")+'</div>':"";last=group;
  const left=cap((parseDay(actualStart(x))-parseDay(start))/86400000/span*100),right=cap(((parseDay(actualEnd(x))-parseDay(start))/86400000+1)/span*100),width=Math.max(0,right-left);
  const related=d.before.size+d.after.size>0,selected=V.ganttFocus===x.id,signal=d.impact?" impact":active(x)&&d.waiting?" waiting":"";
  const focusBtn=related?'<button class="timeline-net" data-action="gantt-focus" data-id="'+esc(x.id)+'" aria-label="Pokaż sieć tematu '+esc(x.id)+'" title="Pokaż sieć tematu">⋈</button>':"";
  const stats=(related?'<span class="tl-dep '+(d.impact?'has-impact':'')+'" title="Otwarte tematy zależne (bezpośrednio i pośrednio)">↗ <b>'+d.open+'</b></span><span class="tl-dep '+(active(x)&&d.waiting?'has-wait':'')+'" title="Niespełnione warunki bezpośrednie">↤ <b>'+d.waiting+'</b></span>':"");
  return prefix+'<div class="labelcell tl-label'+signal+(selected?' tl-selected':'')+'"><div class="tl-title"><small class="fine">'+esc(x.id+" · "+nameOf(x.owner))+'</small><button data-open="'+esc(x.id)+'" title="'+esc(x.title)+'" data-no-i18n>'+esc(x.title)+'</button></div><div class="tl-signals">'+stats+focusBtn+'</div></div><div class="timeline'+(selected?' tl-selected':'')+'">'+todayMarker+'<button class="gbar '+esc(x.status)+(d.impact?' tl-impactbar':'')+'" style="left:'+left+'%;width:'+Math.min(100-left,Math.max(1.2,width))+'%" data-open="'+esc(x.id)+'" title="'+esc(x.title+" | "+shortDate(actualStart(x))+"–"+shortDate(actualEnd(x))+" | "+status(x)[0])+'">'+cap(x.progress)+'%</button></div>';
 }).join("");
 return head("Team Timeline","Plan i wykonane działania, według zespołów, ról lub osób.",tabs+btn("Eksport Gantta do PDF","ganttPdf",attr("track","work"),"outline")+btn("+ Zadanie","new",attr("kind","task"),""))+'<div class="toolbar">'+teamSelect()+'<select class="control" data-filter="ganttGroup" aria-label="Grupowanie">'+opt([["team","Grupuj wg zespołu"],["role","Grupuj wg roli"],["owner","Grupuj wg osoby"],["none","Bez grupowania"]],V.ganttGroup)+'</select><div class="seg">'+btn("‹","gantt-prev","","outline small")+btn("Dzisiaj","gantt-now","","outline small")+btn("›","gantt-next","","outline small")+'</div><span class="fine right">'+esc(fmtDate(start)+" – "+fmtDate(end))+'</span></div>'+dependencyControls+'<div class="timeline-key"><span class="fine"><span class="tl-dep has-impact">↗</span> Otwarte tematy zależne</span><span class="fine"><span class="tl-dep has-wait">↤</span> Niespełnione warunki bezpośrednie</span><span class="fine">⋈ <span>Sieć tematu</span></span><span class="fine right">'+xs.length+' tematów</span></div><div class="card tl-scroll" style="padding:0;overflow:auto"><div class="gantt"><div class="gantt-grid work-timeline"><div class="labelcell tl-colhead"><strong>Temat / zależności</strong></div><div class="timeaxis">'+axis+todayMarker+'</div>'+barRows+'</div></div></div>'+(xs.length?"":empty("Brak zadań w tym przedziale lub filtrze"))+'<div class="flex section">'+pill("W realizacji","blue")+pill("Zablokowane","red")+pill("Zakończone","green")+pill("Do potwierdzenia","amber")+'<span class="fine">Pomarańczowa linia oznacza dzisiaj. Zakończone tematy pokazują przedział od przyjęcia do zamknięcia; pozostałe daty planowane. Kliknij, aby zobaczyć historię.</span></div><p class="fine">Wpływ obejmuje unikalne otwarte tematy bezpośrednio i pośrednio zależne w całej organizacji, również poza widocznym okresem. Zakończone tematy nie otrzymują priorytetu wpływu. Sortowanie nie zmienia statusu ani priorytetu zapisanego w zadaniu.</p>';
}
function goalBox(g,level=0){
 const gp=goalProgress(g.id),kids=S.goals.filter(x=>x.parent===g.id),ts=S.items.filter(x=>x.goalId===g.id&&!["rejected","parked"].includes(x.status));
 return '<div class="card goalcard" style="margin-bottom:13px;border-left-color:'+(level===0?'var(--blue)':level===1?'var(--orange)':'var(--green)')+'"><div class="goalhead"><div><div class="eyebrow">'+esc(C.goals[g.type])+' · '+esc(g.id)+'</div><h3>'+esc(g.title)+'</h3><span class="fine">'+esc(g.team)+' · '+fmtDate(g.start)+' – '+fmtDate(g.due)+' · Waga '+fmtNum(g.weight,1)+'%</span></div><div class="goalvalue" title="'+(gp.valid?"Ważony postęp":"Niekompletne wagi")+'">'+(gp.valid?fmtNum(gp.progress,1)+"%":"—")+'</div></div><div style="margin:12px 0">'+pp(gp.progress)+'</div><div class="flex between"><span class="fine">Suma wag bezpośrednich: '+fmtNum(gp.total,1)+'% '+(gp.valid?"":' · wynik częściowy: '+fmtNum(gp.progress,1)+'%')+'</span>'+'<div class="flex">'+btn("Action Plan","apParent",attr("id",g.id),"outline small")+planBadge(g)+btn("Edytuj","editgoal",attr("id",g.id),"outline small")+'</div></div>'+(g.kpi?'<div class="mini-stat section"><span class="fine">KPI niezależny od postępu</span><strong style="font-size:17px">'+esc(g.kpi)+'</strong><div class="flex between"><span>Bieżący: <b>'+fmtNum(g.current,1)+' '+esc(g.unit)+'</b></span><span>Cel: <b>'+fmtNum(g.target,1)+' '+esc(g.unit)+'</b></span></div></div>':"")+(ts.length?'<div class="goalchildren">'+ts.map(x=>'<div class="goalchild flex" data-open="'+esc(x.id)+'" role="button" tabindex="0" style="cursor:pointer"><div class="rowmain"><strong>'+esc(x.title)+'</strong><div class="fine">'+esc(x.id)+' · '+esc(nameOf(x.owner))+' · waga '+fmtNum(x.weight,1)+'%</div></div><div class="per">'+cap(x.progress)+'%</div><div style="width:82px">'+pp(x.progress)+'</div>'+st(x)+'</div>').join("")+'</div>':"")+(kids.length?'<div class="section" style="padding-left:12px;border-left:1px dashed var(--line)">'+kids.map(x=>goalBox(x,level+1)).join("")+'</div>':"")+'</div>';
}
function strategy(){return portfolio()}
function routingLog(xs){
 const open=xs.filter(x=>active(x)&&x.escalatedTo).sort((a,b)=>(b.escalatedAt||"").localeCompare(a.escalatedAt||""));
 const records=xs.flatMap(x=>(x.blockHistory||[]).map(b=>({x,b}))).sort((a,b)=>b.b.end.localeCompare(a.b.end));
 const events=records.map(({x,b})=>'<tr data-open="'+esc(x.id)+'" tabindex="0"><td>'+esc(x.id+" · "+x.title)+'<div class="fine">'+esc(b.result)+'</div></td><td>'+esc(b.blockHolderName||nameOf(b.blockHolder||b.escalatedTo))+'</td><td><strong>'+esc(b.decisionMakerName||"Brak danych")+'</strong></td><td>'+esc(b.recordedByName||"Brak danych")+'</td><td>'+esc(new Date(b.end).toLocaleString(locale()))+'</td></tr>').join("");
 return '<div class="section">'+card("Otwarte eskalacje",open.length?open.map(x=>'<div class="itemrow" role="button" tabindex="0" data-open="'+esc(x.id)+'"><span class="dot red"></span><div class="rowmain"><strong>'+esc(x.id+" · "+x.title)+'</strong><div class="fine">'+esc(x.escalationNote||x.ownerNote)+'</div><div class="small">'+esc(nameOf(x.escalatedBy))+' → <b>'+esc(nameOf(x.escalatedTo))+'</b> · '+esc(person(x.escalatedTo)?.team)+'</div></div>'+st(x)+'</div>').join(""):empty("Brak otwartych eskalacji"))+'</div><div class="section">'+card("Decyzje o odblokowaniu",events?'<div class="tablewrap"><table><thead><tr><th>Temat i rozwiązanie</th><th>Opiekun blokady przy odblokowaniu</th><th>Decyzję podjął</th><th>Zarejestrowano przez</th><th>Data rejestracji</th></tr></thead><tbody>'+events+'</tbody></table></div>':empty("Po odblokowaniu tematu pojawi się tu zapis decyzji."))+'</div>';
}
function decisions(){
 let xs=S.items.filter(wanted),drItems=S.items.filter(x=>wanted(x)||decisionRequests(x).some(d=>person(d.decider)?.team===V.team)),bs=xs.filter(x=>x.status==="blocked"),ds=xs.filter(x=>x.kind==="decision"),valid=bs.filter(x=>exposure(x)!==null),total=valid.reduce((p,x)=>p+exposure(x),0),costed=bs.filter(x=>num(x.actualCost)!==null);
 return head("Decision Center","Blokady, eskalacje, decyzje i koszt bezczynności.",teamSelect()+btn("+ Decyzja","new",attr("kind","decision"),""))+'<div class="grid grid4">'+metric("Otwarte decyzje",ds.filter(active).length+allDecisions(drItems).filter(({d})=>d.status==="pending").length,"Tematy wymagające decyzji")+metric("Trwające blokady",bs.length,"Zarejestrowane przez zespół","alert")+metric("Koszt szacowany",valid.length?money(total):"—",valid.length+" blokad z wyceną","alert")+metric("Koszt potwierdzony",costed.length?money(costed.reduce((n,x)=>n+Number(x.actualCost),0)):"—","Osobna miara, nie sumujemy","warn")+'</div>'+decisionQueue(drItems)+'<div class="section">'+card("Blokady i zagrożenia",bs.length?'<div class="tablewrap"><table><thead><tr><th>Temat / odpowiedzialność</th><th>Aktualny opiekun blokady</th><th>Czas blokady</th><th>Koszt / dzień</th><th>Szacowany koszt</th><th>Potwierdzony koszt</th><th>Wpływ</th><th>ROI*</th></tr></thead><tbody>'+[...bs].sort((a,b)=>(exposure(b)||0)-(exposure(a)||0)||blockedDays(b)-blockedDays(a)).map(x=>'<tr data-open="'+esc(x.id)+'" data-id="'+esc(x.id)+'" tabindex="0"><td><strong>'+esc(x.title)+'</strong><span class="fine">'+esc(x.id+" · "+x.team)+'</span></td><td><strong>'+esc(nameOf(blockHolder(x)))+'</strong><div class="fine">'+esc(person(blockHolder(x))?.team||"")+'</div></td><td>'+blockedDays(x)+' dni</td><td>'+money(x.dailyCost)+'</td><td class="duedanger">'+money(exposure(x))+'</td><td>'+money(x.actualCost)+'</td><td>'+esc(x.impact||"Nie określono")+'<div class="fine">'+esc(x.impactType||"")+'</div></td><td>'+(roi(x)===null?"—":fmtNum(roi(x),1)+"%")+'</td></tr>').join("")+'</tbody></table></div><p class="fine">* ROI demonstracyjny na podstawie wprowadzonych wartości: (korzyść − inwestycja) / inwestycja. Szacunki i koszty potwierdzone pozostają odrębne.</p>':empty("Brak trwających blokad"))+'</div>'+routingLog(xs)+'<div class="grid grid2 section">'+card("Decyzje otwarte",rows(ds.filter(active),x=>dueText(x)))+card("Decision Log — zakończone",rows(ds.filter(x=>x.status==="done"),x=>'<span class="fine">'+esc(fmtDate(x.completedAt))+'</span>'))+'</div>';
}
function depNode(x,focus=false){return '<button class="depnode '+(focus?"focus ":"")+(x.status==="blocked"?"block":"")+'" data-action="mapfocus" data-id="'+esc(x.id)+'"><span class="fine">'+esc(x.id+' · '+x.team)+'</span><strong>'+esc(x.title)+'</strong>'+st(x)+'</button>';}
function dependencyMap(){
 let x=item(V.mapId)||S.items[0];if(!x)return head("Mapa zależności","Powiązania między tematami.")+empty();
 let up=(x.depends||[]).map(item).filter(Boolean),down=depsAfter(x.id),all=allDownstream(x.id),affected=all.filter(active),goals=[...new Set([x,...all].map(t=>t.goalId).filter(Boolean))].map(goal).filter(Boolean);
 return head("Mapa zależności","Zobacz, czego temat potrzebuje i jakie działania może blokować.",btn("Szczegóły tematu","open",attr("id",x.id),""))+'<div class="toolbar"><select class="control" data-filter="mapId" aria-label="Temat mapy" style="width:min(100%,520px)">'+opt(S.items.map(y=>[y.id,y.id+" — "+y.title]),x.id)+'</select></div><div class="grid grid3">'+metric("Warunki wstępne",up.length,waiting(x).length+" niezakończonych")+metric("Zależne otwarte",affected.length,"Bezpośrednie i pośrednie","warn")+metric("Powiązane inicjatywy",goals.length,"Możliwy wpływ strategiczny","blue")+'</div><div class="card section"><div class="panelhead"><h2>Relacje bezpośrednie</h2><span class="fine">Kliknij węzeł, aby przejść po mapie</span></div><div class="dep-flow"><div class="dep-col"><h3>Wcześniejsze działania</h3>'+(up.map(a=>depNode(a)).join("")||empty("Brak warunków"))+'</div><div class="connector">→</div><div class="dep-col"><h3>Wybrany temat</h3>'+depNode(x,true)+'</div><div class="connector">→</div><div class="dep-col"><h3>Zależne działania</h3>'+(down.map(a=>depNode(a)).join("")||empty("Brak zależnych"))+'</div></div></div><div class="grid grid2 section">'+card("Dalszy możliwy wpływ",rows(affected,x=>st(x)))+card("Powiązane cele",goals.map(g=>'<div class="itemrow"><div class="rowmain"><strong>'+esc(g.title)+'</strong><div class="fine">'+esc(g.id+" · "+C.goals[g.type])+'</div></div><button class="linkbtn" '+route("strategy")+'>Przejdź</button></div>').join("")||empty("Brak powiązania strategicznego"))+'</div><div class="approval">Niezakończona zależność jest sygnałem ostrzegawczym. Nie zmieniamy automatycznie statusu innych tematów — reguły zatrzymania procesu pozostają do uzgodnienia.</div>';
}
function mean(nums){return nums.length?nums.reduce((a,b)=>a+b,0)/nums.length:null;}
function analytics(){
 let xs=S.items.filter(wanted),opened=xs.filter(active),bs=opened.filter(x=>x.status==="blocked"),accepted=xs.filter(x=>x.acceptedAt&&x.createdAt),done=xs.filter(x=>x.completedAt&&x.acceptedAt),onTime=done.filter(x=>x.due&&String(x.completedAt).slice(0,10)<=x.due),hasDue=done.filter(x=>x.due),decDone=done.filter(x=>x.kind==="decision"),decisionDays=mean(decDone.map(x=>elapsed(x.createdAt,x.completedAt))),reaction=mean(accepted.map(x=>elapsed(x.createdAt,x.acceptedAt))),exec=mean(done.map(x=>elapsed(x.acceptedAt,x.completedAt)));
 let teams=C.teams.filter(x=>V.team==="all"||x===V.team),counts=teams.map(t=>{let a=opened.filter(x=>x.team===t);return {team:t,total:a.length,blocked:a.filter(x=>x.status==="blocked").length,rbg:a.reduce((n,x)=>n+(estimate(x)||0),0),unknown:a.filter(x=>estimate(x)===null).length,wait:a.filter(x=>waiting(x).length).length};}),max=Math.max(1,...counts.map(x=>x.rbg)),maxCount=Math.max(1,...counts.map(x=>x.total));
 const formal=allDecisions(xs).filter(({d})=>["approved","rejected"].includes(d.status)&&d.decidedAt),formalDays=mean(formal.map(({d})=>elapsed(d.createdAt,d.decidedAt)));
 let warnings=opened.filter(x=>x.status==="blocked"||x.due&&x.due<iso()||waiting(x).length||days(x.events?.at(-1)?.at||x.createdAt,iso())>=7).sort((a,b)=>(exposure(b)||0)-(exposure(a)||0));
 return head("Management Analytics","Wskaźniki pracy zespołu, bottlenecks i wczesne ostrzeganie.",teamSelect()+btn("Reguły RBG","estimateRules","","outline"))+'<div class="grid grid4">'+metric("Śr. czas reakcji",reaction===null?"—":fmtNum(reaction,1)+" d",accepted.length+" przyjętych tematów")+metric("Śr. czas realizacji",exec===null?"—":fmtNum(exec,1)+" d",done.length+" zakończonych")+metric("Terminowość",hasDue.length?fmtNum(onTime.length/hasDue.length*100)+"%":"—",onTime.length+" z "+hasDue.length+" zakończonych","good")+metric("Śr. czas do decyzji",decisionDays===null?"—":fmtNum(decisionDays,1)+" d",decDone.length+" zakończonych decyzji","warn")+'</div><div class="section">'+card("Decision Request",'<div class="grid grid2">'+metric("Rozstrzygnięte wnioski",formal.length,"Decyzje zatwierdzone lub odrzucone")+metric("Śr. czas rozstrzygnięcia",formalDays===null?"—":fmtNum(formalDays,2)+" d","Od zgłoszenia do decyzji")+'</div>')+'</div><div class="grid grid2 section">'+card("Szacowana czasochłonność aktywnych tematów",counts.map(x=>'<div class="barline"><div class="flex between"><b class="small">'+esc(x.team)+'</b><span class="small">'+fmtNum(x.rbg,1)+' RBG · '+x.unknown+' bez normy</span></div><div class="progress"><span style="width:'+cap(x.rbg/max*100)+'%"></span></div></div>').join("")+'<p class="fine">Normy kategorii są przykładową konfiguracją, nie założeniem organizacyjnym. Nie utożsamiamy RBG z czasem kalendarzowym ani nie obliczamy wykorzystania bez danych o dostępności.</p>')+card("Obciążenie i bottlenecks",counts.map(x=>'<div class="barline"><div class="flex between"><b class="small">'+esc(x.team)+'</b><span class="small">'+x.total+' aktywne · '+x.blocked+' blokady · '+x.wait+' oczekuje</span></div><div class="progress orange"><span style="width:'+cap(x.total/maxCount*100)+'%"></span></div></div>').join(""))+'</div><div class="section">'+card("Early Warning — tematy wymagające uwagi",rows(warnings,x=>pill(x.status==="blocked"?"Blokada":x.due&&x.due<iso()?"Termin":waiting(x).length?"Zależność":"Brak aktualizacji","amber"))+'<p class="fine">Próg 7 dni od ostatniego zdarzenia jest wyłącznie ilustracyjny. Docelowe progi oraz mierniki skuteczności decyzji wymagają akceptacji.</p>')+'</div>';
}
function tokens(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").split(/[^a-z0-9ąćęłńóśźż]+/g).filter(x=>x.length>3);}
function similar(q,ignore="",limit=5){let qs=new Set(tokens(q));if(!qs.size)return [];return S.items.filter(x=>x.id!==ignore&&!x.confidential).map(x=>{let ts=new Set(tokens([x.title,x.description,x.result,...(x.labels||[])].join(" ")));let n=[...qs].filter(w=>ts.has(w)).length;return{x,n};}).filter(y=>y.n>0).sort((a,b)=>b.n-a.n||Number(b.x.status==="done")-Number(a.x.status==="done")).slice(0,limit).map(o=>o.x);}
function knowledge(){
 const q=V.knowledgeQuery,found=q?similar(q,"",20):S.items.filter(x=>x.status==="done"&&x.result),ideas=S.items.filter(x=>x.kind==="idea");
 return head("Organizational Intelligence","Wykorzystuj wiedzę z wcześniejszych tematów i zgłaszaj usprawnienia.",btn("+ Pomysł","new",attr("kind","idea"),""))+'<div class="card"><h2>Szukaj podobnych spraw i rozwiązań</h2><form id="knowledgeSearch" class="flex"><input type="search" class="control" style="flex:1" name="query" placeholder="np. problem danych, standard, rutyny" value="'+esc(q)+'"><button class="btn">Szukaj</button></form><div class="section">'+(found.length?found.map(x=>'<div class="itemrow" data-open="'+esc(x.id)+'" role="button" tabindex="0"><div class="rowmain"><strong>'+esc(x.title)+'</strong><span class="fine">'+esc(x.id+' · '+x.team)+'</span><p class="small">'+esc(x.result||x.description||"Brak opisanego rezultatu")+'</p></div><div>'+st(x)+'</div></div>').join(""):empty("Brak podobnych tematów"))+'</div><p class="fine">Dopasowanie demonstracyjne wykorzystuje wspólne słowa w tytule, opisie, wyniku i etykietach. Nie jest oceną AI ani automatycznym potwierdzeniem duplikatu.</p></div><div class="grid grid2 section">'+card("Continuous Improvement",rows(ideas,x=>st(x)))+card("Recognition",rows([...S.items].filter(x=>x.kudos>0).sort((a,b)=>b.kudos-a.kudos),x=>'<span class="pill blue">'+x.kudos+' kudos</span>')+'<p class="fine">Kudos dotyczy konkretnego rezultatu. Brak rankingu osób w demonstratorze.</p>')+'</div>';
}
function reportData(){if(V.snapshot){let snap=publicSnapshots().find(x=>x.id===V.snapshot);if(snap)return {items:snap.items,goals:snap.goals,from:snap.from,to:snap.to,at:snap.at,name:snap.name};}return{items:S.items.map(x=>publicItem(x)),goals:S.goals,from:V.reviewFrom,to:V.reviewTo,at:null,name:"Bieżący przegląd"};}
const bi=(pl,en)=>S.language==="en"?en:pl;
const l10n=t=>S.language==="en"?translatedText(t):t;
const reviewStatuses=[["new","#9aa8bf"],["accepted","#6181c9"],["in_progress","#263de8"],["blocked","#bd3551"],["review","#d99516"],["done","#16834e"],["rejected","#636c7a"],["parked","#bdc4d2"]];
const dateKey=value=>{
 if(!value)return "";if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
 const date=new Date(value);if(!Number.isFinite(date.getTime()))return "";
 return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");
};
function reviewModel(){
 const d=reportData(),asOf=dateKey(d.at)||iso();
 const xs=d.items.filter(x=>V.team==="all"||x.team===V.team);
 const within=(date,from=d.from,to=d.to)=>{const a=dateKey(date);return !!a&&a>=from&&a<=to;};
 const completed=xs.filter(x=>x.status==="done"&&within(x.completedAt));
 const accepted=xs.filter(x=>!parked(x)&&within(x.acceptedAt));
 const planned=xs.filter(x=>active(x)&&x.due&&x.due>=d.to);
 const blocks=xs.filter(x=>x.status==="blocked");
 const events=xs.flatMap(x=>(x.events||[]).filter(e=>within(e.at)).map(e=>({...e,id:x.id,title:x.title}))).sort((a,b)=>b.at.localeCompare(a.at));
 const teams=V.team==="all"?[...new Set([...C.teams,...xs.map(x=>x.team).filter(Boolean)])]:[V.team];
 const age=x=>x.blockedAt&&dateKey(x.blockedAt)?days(dateKey(x.blockedAt),asOf):null;
 const cost=x=>age(x)!==null&&num(x.dailyCost)!==null&&!x.confidential?Math.round(age(x)*Number(x.dailyCost)):null;
 return {d,xs,completed,accepted,planned,blocks,events,teams,asOf,age,cost,within};
}
function reviewBuckets(from,to){
 const start=parseDay(from),finish=parseDay(to);if(!Number.isFinite(start)||!Number.isFinite(finish)||start>finish)return [];
 const count=Math.floor((finish-start)/86400000)+1,step=count<=14?1:count<=84?7:count<=168?14:count<=336?28:Math.ceil(count/12);
 const result=[];for(let p=start;p<=finish;p+=step*86400000){
  const q=Math.min(finish,p+(step-1)*86400000),a=new Date(p).toISOString().slice(0,10),b=new Date(q).toISOString().slice(0,10);
  result.push({from:a,to:b,label:shortDate(a),detail:fmtDate(a)+(a===b?"":" – "+fmtDate(b))});
 }return result;
}
function drillAttr(chart,team="",kind="",from="",to="",scope="",owner=""){return 'data-action="reviewDrill" '+attr("chart",chart)+" "+attr("team",team)+" "+attr("kind",kind)+" "+attr("from",from)+" "+attr("to",to)+" "+attr("scope",scope)+" "+attr("owner",owner);}
function reviewGroupDrill(chart,g,kind){return drillAttr(chart,g.team,kind,"","",g.scope,g.owner);}
function reviewChart(title,sub,body){return '<section class="review-chart card"><div class="review-chart-title"><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p></div>'+body+'</section>';}
function reviewLegend(items){return '<div class="review-legend">'+items.map(([name,color])=>'<span><i style="--swatch:'+color+'"></i>'+esc(name)+'</span>').join("")+'</div>';}
function reviewTip(team,label,n){return team+" · "+label+" · "+fmtNum(n);}
function reviewBreakdown(m){
 const selected=V.team!=="all",ownerKey=x=>String(x.owner||"");
 const mk=(scope,team,owner,label,items,total=false)=>({scope,team,owner,label,items,total,accepted:items.filter(x=>!parked(x)&&m.within(x.acceptedAt)),completed:items.filter(x=>x.status==="done"&&m.within(x.completedAt)),blocks:items.filter(x=>x.status==="blocked")});
 const company=mk("company","","",bi("TOTAL firmy","COMPANY TOTAL"),m.d.items,true);
 const teamTotal=selected?mk("team",V.team,"",bi("TOTAL zespołu","TEAM TOTAL"),m.xs,true):null;
 const totals=teamTotal?[teamTotal,company]:[company];
 let detail;
 if(selected){
  const ids=[...new Set([...members(V.team).map(p=>String(p.id)),...m.xs.map(ownerKey)])];
  detail=ids.map(id=>mk("owner",V.team,id,id?(person(id)?.name||id):bi("Bez przypisania","Unassigned"),m.xs.filter(x=>ownerKey(x)===id))).sort((a,b)=>a.label.localeCompare(b.label,locale()));
 }else detail=m.teams.map(team=>mk("team",team,"",l10n(team),m.xs.filter(x=>x.team===team)));
 return {selected,totals,detail};
}
function reviewBreakdownRows(groups,render){
 return '<div class="review-total-zone">'+groups.totals.map(g=>render(g,groups.totals)).join("")+'</div><div class="review-detail-zone">'+groups.detail.map(g=>render(g,groups.detail)).join("")+'</div>';
}
function reviewFlowByGroup(groups,includeDetail){
 const row=(g,scale)=>{
  const peak=Math.max(1,...scale.flatMap(x=>[x.accepted.length,x.completed.length]));
  const bar=(kind,n,color,label)=>'<button class="review-pair-meter" '+reviewGroupDrill("flow",g,kind)+' title="'+esc(reviewTip(g.label,label,n))+'" aria-label="'+esc(reviewTip(g.label,label,n))+'" '+(n?"":"disabled")+'><span class="review-pair-track"><i style="--meter:'+color+';width:'+n/peak*100+'%"></i></span><b>'+fmtNum(n)+'</b></button>';
  return '<div class="review-pair-row '+(g.total?'review-total-row':'')+'"><span class="review-team">'+esc(g.label)+'</span><div>'+bar("accepted",g.accepted.length,"#263de8",bi("Przyjęte","Accepted"))+bar("done",g.completed.length,"#16834e",bi("Zakończone","Completed"))+'</div></div>';
 };
 return '<div class="review-total-zone">'+groups.totals.map(g=>row(g,groups.totals)).join("")+'</div>'+(includeDetail?'<div class="review-detail-zone">'+groups.detail.map(g=>row(g,groups.detail)).join("")+'</div>':"");
}
function reviewCharts(m){
 const {d,completed,accepted,blocks,asOf,age,cost,within}=m,groups=reviewBreakdown(m),selected=groups.selected;
 const stateLegend=reviewLegend(reviewStatuses.map(([k,c])=>[l10n(C.statuses[k][0]),c]));
 const statusGraph=reviewBreakdownRows(groups,(g,scale)=>{
  const max=Math.max(1,...scale.map(x=>x.items.length));
  const segs=reviewStatuses.map(([key,color])=>{const n=g.items.filter(x=>x.status===key).length;if(!n)return "";const title=reviewTip(g.label,l10n(C.statuses[key][0]),n);
   return '<button class="review-segment" style="--seg:'+color+';--seg-ink:'+(["new","accepted","review","parked"].includes(key)?"#101737":"#fff")+';flex:'+n+'" '+reviewGroupDrill("state",g,key)+' title="'+esc(title)+'" aria-label="'+esc(title)+'">'+(n/max>=.075?fmtNum(n):"")+'</button>';
  }).join("");
  return '<div class="review-status-row '+(g.total?'review-total-row':'')+'"><span class="review-team">'+esc(g.label)+'</span><div class="review-bar-track">'+(g.items.length?'<div class="review-stack" style="width:'+g.items.length/max*100+'%">'+segs+'</div>':'<span class="review-no-data">—</span>')+'</div><b>'+fmtNum(g.items.length)+'</b></div>';
 });
 const flow=reviewBuckets(d.from,d.to).map(b=>({...b,in:accepted.filter(x=>within(x.acceptedAt,b.from,b.to)).length,out:completed.filter(x=>within(x.completedAt,b.from,b.to)).length}));
 const peak=Math.max(1,...flow.flatMap(b=>[b.in,b.out]));
 const flowGraph=flow.length?'<div class="review-flow-scroll"><div class="review-flow" style="--cols:'+flow.length+'">'+flow.map(b=>{
  const bar=(kind,n,color,label)=>'<button class="review-flow-bar" style="--fill:'+color+';--height:'+n/peak*100+'%" '+drillAttr("flow","",kind,b.from,b.to)+' title="'+esc(b.detail+" · "+label+": "+n)+'" aria-label="'+esc(b.detail+" · "+label+": "+n)+'" '+(n?"":"disabled")+'><span class="review-flow-value">'+fmtNum(n)+'</span><i></i></button>';
  return '<div class="review-flow-col"><div class="review-flow-pair">'+bar("accepted",b.in,"#263de8",bi("Przyjęte","Accepted"))+bar("done",b.out,"#16834e",bi("Zakończone","Completed"))+'</div><span class="review-flow-date" title="'+esc(b.detail)+'">'+esc(b.label)+'</span></div>';
 }).join("")+'</div></div>':empty();
 const flowLegend=reviewLegend([[bi("Przyjęte do realizacji","Accepted for delivery"),"#263de8"],[bi("Zakończone","Completed"),"#16834e"]]);
 const otd=reviewBreakdownRows(groups,g=>{const valid=g.completed.filter(x=>!!x.due),on=valid.filter(x=>dateKey(x.completedAt)<=x.due),late=valid.filter(x=>dateKey(x.completedAt)>x.due),pct=valid.length?on.length/valid.length*100:null;
  const seg=(kind,items,color,label)=>items.length?'<button class="review-segment" style="--seg:'+color+';flex:'+items.length+'" '+reviewGroupDrill("otd",g,kind)+' title="'+esc(reviewTip(g.label,label,items.length))+'" aria-label="'+esc(reviewTip(g.label,label,items.length))+'">'+(items.length/valid.length>=.12?fmtNum(items.length):"")+'</button>':"";
  return '<div class="review-otd-row '+(g.total?'review-total-row':'')+'"><span class="review-team">'+esc(g.label)+'</span><div><div class="review-bar-track">'+(valid.length?'<div class="review-stack">'+seg("on",on,"#16834e",bi("W terminie","On time"))+seg("late",late,"#bd3551",bi("Po terminie","Late"))+'</div>':'<span class="review-no-data">—</span>')+'</div><small>'+esc(on.length+" / "+valid.length+" · "+bi("bez terminu","no due date")+": "+(g.completed.length-valid.length))+'</small></div><b>'+esc(pct===null?"—":fmtNum(pct,0)+"%")+'</b></div>';
 });
 const bm=g=>{const ages=g.blocks.map(age).filter(n=>n!==null),costs=g.blocks.map(cost).filter(n=>n!==null);return {count:g.blocks.length,age:ages.length?Math.max(...ages):null,amount:costs.length?costs.reduce((a,b)=>a+b,0):null,coverage:costs.length};};
 const blockGraph='<div class="review-block-head"><span>'+ (selected?bi("Pracownik / blokady","Employee / blockers"):bi("Zespół / blokady","Team / blockers"))+'</span><span>'+bi("Najstarsza · dni","Oldest · days")+'</span><span>'+bi("Szac. koszt · PLN","Est. cost · PLN")+'</span></div>'+reviewBreakdownRows(groups,(g,scale)=>{
  const v=bm(g),maxAge=Math.max(1,...scale.map(s=>bm(s).age||0)),maxCost=Math.max(1,...scale.map(s=>bm(s).amount||0));
  const bar=(value,maximum,color,label,kind)=>value===null?'<span class="review-block-nil">—</span>':'<button class="review-block-meter" '+reviewGroupDrill("blocks",g,kind)+' aria-label="'+esc(g.label+" · "+label)+'" title="'+esc(g.label+" · "+label)+'"><span class="review-block-value">'+esc(label)+'</span><span class="review-block-track"><i style="--meter:'+color+';width:'+value/maximum*100+'%"></i></span></button>';
  return '<div class="review-block-row '+(g.total?'review-total-row':'')+'"><button class="review-team review-team-link" '+reviewGroupDrill("blocks",g,"all")+' '+(v.count?"":"disabled")+'>'+esc(g.label)+' <b>'+v.count+'</b></button>'+bar(v.age,maxAge,"#d99516",v.age===null?"—":fmtNum(v.age),"age")+'<div>'+bar(v.amount,maxCost,"#bd3551",v.amount===null?"—":fmtNum(v.amount),"cost")+'<small>'+esc(v.coverage+" / "+v.count+" "+bi("z wyceną","estimated"))+'</small></div></div>';
 });
 const kpiValid=completed.filter(x=>x.due),timely=kpiValid.filter(x=>dateKey(x.completedAt)<=x.due).length,known=blocks.map(cost).filter(n=>n!==null);
 return '<div class="review-executive section '+(selected?'review-employee-view':'')+'"><div class="review-exec-head"><h3>'+bi("Sprawczość organizacji","Organizational execution")+(selected?' · '+esc(l10n(V.team)):"")+'</h3><span class="fine">'+bi("Stan na","As of")+' '+fmtDate(asOf)+' · '+m.events.length+' '+bi("zdarzeń w okresie","events in period")+'</span></div><div class="review-summary">'+metric(bi("Przyjęte w okresie","Accepted in period"),accepted.length,bi("Do realizacji","For delivery"),"blue")+metric(bi("Zakończone w okresie","Completed in period"),completed.length,bi("Z zapisanym zamknięciem","Recorded closure"),"good")+metric(bi("Terminowość","On-time completion"),kpiValid.length?fmtNum(timely/kpiValid.length*100,1)+"%":"—",timely+" / "+kpiValid.length+" "+bi("z terminem","with due date"),"good")+metric(bi("Szacowany koszt blokad","Estimated blocker cost"),known.length?money(known.reduce((a,b)=>a+b,0)):"—",known.length+" / "+blocks.length+" "+bi("z wyceną","estimated"),"alert")+'</div><div class="review-visual-grid">'+
 reviewChart(selected?bi("Rejestr według pracowników i statusów","Register by employee and status"):bi("Rejestr według zespołów i statusów","Register by team and status"),bi("Stan rejestru lub migawki · liczba tematów","Live or snapshot state · item count"),stateLegend+statusGraph)+
 reviewChart(selected?bi("Przepływ realizacji według pracowników","Delivery flow by employee"):bi("Przepływ realizacji","Delivery flow"),bi("Przyjęcia i zamknięcia w wybranym okresie","Acceptances and closures in the selected period"),flowLegend+reviewFlowByGroup(groups,selected)+(selected?"":flowGraph+'<p class="review-note">'+bi("Przedziały są dostosowane do długości wybranego okresu; liczby bazują na zapisanych datach przyjęcia i zamknięcia.","Intervals adapt to the selected date range; counts use recorded acceptance and closure dates.")+'</p>'))+
 reviewChart(bi("Terminowość realizacji","On-time completion"),bi("Zakończone w okresie, z określonym terminem","Completed in the period with a recorded due date"),reviewLegend([[bi("W terminie","On time"),"#16834e"],[bi("Po terminie","Late"),"#bd3551"]])+otd)+
 reviewChart(bi("Wiek i koszt otwartych blokad","Open blocker age and cost"),bi("Najstarsza blokada i suma dostępnych szacunków","Oldest blocker and total available estimates"),blockGraph+'<p class="review-note">'+bi("Brak wyceny nie oznacza zerowego kosztu. Koszt szacowany = dni blokady × koszt dzienny; szczegóły poufne pominięte.","A missing estimate is not a zero cost. Estimate = days blocked × daily cost; confidential details excluded.")+'</p>')+
 '</div><p class="review-note">'+bi("Kliknij segment wykresu, aby przejrzeć tematy. TOTAL firmy obejmuje wszystkie zespoły w tym samym rejestrze lub migawce i okresie. Sumy i szczegóły mają odrębne skale liczebności i kosztu; terminowość jest liczona z liczby zakończonych z terminem. Przypisanie według zespołu i aktualnego wykonawcy. Parking poza przepływem realizacji.","Select a chart segment to review items. COMPANY TOTAL covers all teams in the same register or snapshot and date range. Totals and details have separate count and cost scales; on-time performance is calculated from completed items with a due date. Attribution is based on owning team and current assignee. Parking is excluded from delivery flow.")+'</p></div>';
}
function reviewDrill({chart,team,kind,from,to,scope,owner}){
 const m=reviewModel(),inTeam=x=>!team||x.team===team;
 const pool=scope==="company"?m.d.items:scope==="team"?m.d.items.filter(inTeam):scope==="owner"?m.d.items.filter(x=>inTeam(x)&&String(x.owner||"")===String(owner||"")):m.xs.filter(inTeam);
 const scopeLabel=scope==="company"?bi("TOTAL firmy","COMPANY TOTAL"):scope==="owner"?((owner?(person(owner)?.name||owner):bi("Bez przypisania","Unassigned"))+" · "+l10n(team)):scope==="team"&&team===V.team?bi("TOTAL zespołu","TEAM TOTAL")+" · "+l10n(team):team?l10n(team):V.team==="all"?bi("Wszystkie zespoły","All teams"):l10n(V.team);
 let list=[],title="";
 if(chart==="state"){list=pool.filter(x=>x.status===kind);title=l10n(C.statuses[kind]?.[0]||kind);}
 else if(chart==="flow"){const a=from||m.d.from,b=to||m.d.to;list=pool.filter(x=>kind==="accepted"?!parked(x)&&m.within(x.acceptedAt,a,b):x.status==="done"&&m.within(x.completedAt,a,b));title=(kind==="accepted"?bi("Przyjęte do realizacji","Accepted for delivery"):bi("Zakończone","Completed"))+" · "+fmtDate(a)+" – "+fmtDate(b);}
 else if(chart==="otd"){list=pool.filter(x=>x.status==="done"&&m.within(x.completedAt)&&x.due&&(kind==="on"?dateKey(x.completedAt)<=x.due:dateKey(x.completedAt)>x.due));title=kind==="on"?bi("W terminie","On time"):bi("Po terminie","Late");}
 else if(chart==="blocks"){list=pool.filter(x=>x.status==="blocked").filter(x=>kind==="cost"?m.cost(x)!==null:kind==="age"?m.age(x)!==null:true).sort((a,b)=>(kind==="cost"?(m.cost(b)||0)-(m.cost(a)||0):(m.age(b)||0)-(m.age(a)||0)));title=bi("Otwarte blokady","Open blockers");}
 else return;
 V.modal={type:"reviewDrill"};
 const detail=x=>chart==="blocks"?[m.age(x)===null?"—":fmtNum(m.age(x))+" "+bi("dni","days"),m.cost(x)===null?bi("bez wyceny","no estimate"):money(m.cost(x))].join(" · "):chart==="otd"?fmtDate(x.completedAt)+" / "+fmtDate(x.due):chart==="flow"?fmtDate(kind==="accepted"?x.acceptedAt:x.completedAt):"";
 const body=list.length?list.map(x=>'<div class="itemrow" '+(V.snapshot?"":'data-open="'+esc(x.id)+'" role="button" tabindex="0"')+'><span class="dot '+status(x)[1]+'"></span><div class="rowmain"><strong data-no-i18n>'+esc(x.title)+'</strong><span class="fine">'+esc(x.id+" · "+nameOf(x.owner)+" · "+l10n(x.team))+'</span>'+(detail(x)?'<div class="fine">'+esc(detail(x))+'</div>':'')+'</div>'+st(x)+'</div>').join(""):empty();
 modal(title+' · '+scopeLabel,'<p class="small">'+list.length+' '+bi("tematów","items")+' · '+(V.snapshot?bi("Zapisana migawka","Saved snapshot"):bi("Dane bieżące","Live data"))+'</p>'+body,btn(bi("Zamknij","Close"),"close","","outline"));
}


function review(){
 const model=reviewModel(),{d,xs,completed,planned,blocks,events}=model;
 let content='<div class="report-sheet"><div class="eyebrow">Management review · rev '+C.version+'</div><h2>'+esc(d.name)+'</h2><p class="muted small">'+esc(fmtDate(d.from)+" — "+fmtDate(d.to))+' · '+esc(V.team==="all"?"Wszystkie zespoły":V.team)+' · '+(d.at?"Migawka "+fmtDate(d.at):"Dane bieżące")+'</p>'+reviewCharts(model)+'<h3>Rezultaty w okresie</h3>'+(completed.length?'<div class="tablewrap"><table><thead><tr><th>Temat</th><th>Rezultat</th><th>Data</th></tr></thead><tbody>'+completed.map(x=>'<tr><td>'+esc(x.id+" · "+x.title)+'</td><td>'+esc(x.result||"Nie podano")+'</td><td>'+fmtDate(x.completedAt)+'</td></tr>').join("")+'</tbody></table></div>':empty("Brak zakończonych tematów w tym okresie"))+'<h3>Plany i zobowiązania</h3>'+rows(planned.slice(0,12),x=>dueText(x))+'<h3>Blokady i potrzebne decyzje</h3>'+rows(blocks,x=>st(x))+'<h3>Postęp strategiczny (stan rejestru)</h3>'+d.goals.filter(g=>g.type!=="initiative"&&(V.team==="all"||g.type==="company"||g.team===V.team)).map(g=>{const p=goalProgress(g.id,new Set(),d);return '<div class="barline"><div class="flex between"><b class="small">'+esc(g.title)+'</b><span>'+ (p.valid?fmtNum(p.progress,1)+"%":"Niekompletne wagi")+'</span></div>'+pp(p.progress)+'<p class="fine">KPI: '+esc(g.kpi||"—")+' · '+fmtNum(g.current,1)+' '+esc(g.unit||"")+' / '+fmtNum(g.target,1)+' '+esc(g.unit||"")+'</p></div>';}).join("")+'<p class="fine">Raport demonstracyjny. Zapis PDF dostępny przez funkcję drukowania przeglądarki. Dane okresowe są oparte na zapisanych datach; statusy, blokady i cele pokazują stan rejestru lub zapisanej migawki, nie rekonstrukcję dowolnej daty w przeszłości.</p></div>';
 return head("Management Review","Przeglądy okresowe, rezultaty i zachowane historyczne migawki.",btn("Eksport JSON","exportReview","","outline")+btn("Drukuj / PDF","print","",""))+'<div class="toolbar">'+teamSelect()+'<label class="small">Od <input class="control" type="date" data-filter="reviewFrom" value="'+esc(V.reviewFrom)+'" '+(V.snapshot?"disabled":"")+'></label><label class="small">Do <input class="control" type="date" data-filter="reviewTo" value="'+esc(V.reviewTo)+'" '+(V.snapshot?"disabled":"")+'></label><select class="control" data-filter="snapshot" aria-label="Przegląd lub migawka">'+opt([["","Bieżący przegląd"],...S.snapshots.map(s=>[s.id,s.name+" · "+fmtDate(s.at)])],V.snapshot)+'</select>'+btn("Zapisz migawkę","snapshot","",V.snapshot?"outline":"secondary")+'</div>'+(V.snapshot?content.replace(/ data-open="[^"]*" role="button" tabindex="0"/g,""):content);
}
function requirements(){
 return head("Wymagania","Dokumentacja techniczna i wymagania dla IT klienta.")+'<section class="card"><div class="panelhead"><h2>MGMT OS – IT Deployment Requirements</h2>'+pill("DRAFT rev 1.0.0","blue")+'</div><p>Architektura, infrastruktura, bezpieczeństwo, podział odpowiedzialności oraz kryteria odbioru pilotażu.</p><p class="fine">Dokument Word · język polski</p><a class="btn" style="text-decoration:none" href="docs/MGMT_OS_IT_Deployment_Requirements_DRAFT_rev_1.0.0.docx" download="MGMT_OS_IT_Deployment_Requirements_DRAFT_rev_1.0.0.docx">Pobierz dokument Word</a></section>';
}
function help(){
 const qa=[["Jak zapisać Gantta do PDF?","W Team Timeline wybierz Eksport Gantta do PDF. W oknie drukowania wybierz Zapisz jako PDF; raport zawiera widoczny zakres, filtry, sortowanie, statusy i zależności. Układ jest przygotowany poziomo na A4."],["Jak czytać wykresy Management Review?","Wybierz zespół, aby automatycznie przejść do pracowników. TOTAL zespołu i TOTAL firmy dotyczą tego samego okresu i rejestru lub migawki. Statusy i blokady pokazują stan rejestru, przepływ i terminowość dotyczą okresu. Przypisanie następuje według wykonawcy. Kliknij segment wykresu, aby zobaczyć listę tematów."],["Jak działa parking?","Wybierz Parking podczas tworzenia tematu. Nie wymaga terminu i nie wchodzi do aktywnego harmonogramu ani obciążenia. Autor lub właściciel może uruchomić temat dla siebie albo delegować z terminem."],["Jak działa Decision Request?","W temacie wybierz Poproś o decyzję, wskaż decydenta, termin, warianty i rekomendację. Decydent odpowiada w My Day; rozstrzygnięcie zapisuje się w historii bez zmiany statusu zadania nadrzędnego."],["Jak działają tematy poufne?","Oznacz temat jako poufny podczas tworzenia lub edycji. Zgłaszający, aktualny wykonawca oraz aktualny opiekun blokady mogą odsłonić treść dopiero po kliknięciu Pokaż treść. Osoba zaproszona do Action Plan ma dostęp wyłącznie do własnego działania, jeśli nie jest uprawniona do całego tematu. Ukryj treść, Escape lub zmiana okna ponownie maskują treść. Listy, wyszukiwarka i eksporty pozostają zamaskowane. Tylko autor może zdjąć poufność w szczegółach tematu, potwierdzając upublicznienie całej treści, historii i Action Plan. Zmiana trafia do historii. Jest to symulacja interfejsu — nie rzeczywista kontrola dostępu. Nie wpisuj danych poufnych."],["Jak działa Action Plan?","Dodaj działanie w dowolnym temacie, celu lub inicjatywie. Wybierz wykonawcę i termin. Działanie pojawi się w My Day tej osoby. Uzupełnienie rezultatu zamyka działanie, nie temat nadrzędny. Postęp Action Plan nie jest dodatkowo wliczany do strategii."],["Jak działa Kanban?","W Request Center wybierz Kanban. Przeciągnij kartę do kolejnej kolumny albo wybierz Przenieś do… na karcie. Przebieg Status realizacji zmienia formalny status zgodnie z procesem. Własne przebiegi porządkują karty niezależnie od statusu. W Zarządzaj przebiegami można dodawać, zmieniać kolejność i nazwy kolumn."],["Kto otrzyma eskalację?","Wybierz adresata i opisz oczekiwaną decyzję. Temat trafi do jego My Day oraz do otwartych eskalacji w Decision Center. Przy zablokowanym temacie adresat przejmuje opiekę nad blokadą. Może ją odblokować, eskalować lub delegować dalej. Poprzedni adresaci pozostają w historii. Właściciel zadania nie zmienia się. Demo nie wysyła e-maili."],["Jak zapisać decyzję o odblokowaniu?","Aktualny opiekun blokady wybiera Odblokuj i opisuje rozwiązanie. Aplikacja zapisuje jego profil jako decydenta i rejestrującego wraz z czasem wpisu. Jeśli przekazał blokadę dalej, te uprawnienia przejmuje nowy opiekun. Historię znajdziesz w temacie oraz w Decision Center."],["Jak zmienić perspektywę?","Kliknij inicjały u góry. W My Day zobaczysz zadania wybranej osoby. W Request Center wybierz Przypisane do mnie lub Zgłoszone przeze mnie. To symulacja bez kontroli dostępu."],["Jak przećwiczyć delegowanie?","Wybierz Annę Borowską i otwórz R-125 w My Day. Przyjmij temat, deleguj go do Ewy Maj. Jako Ewa zgłoś blokadę i eskaluj do Adama Brzeskiego (COO). Otwórz jego My Day."],["Jak pokazać strategie na osi?","Wybierz Strategie i cele → Oś czasu lub Team Timeline → Strategia. Wybierz dział i rozwiń cele. Wypełnienie oznacza bieżący postęp, a długość paska planowany czas. Zadania bez inicjatywy pozostają na osi operacyjnej."],["Jak zresetować demo?","Wybierz Lenę Wolską i ponownie otwórz listę profili. Przywracanie danych dotyczy tylko tej przeglądarki. Wcześniej możesz wyeksportować dane."],["Czy to prawdziwe dane i konta?","Nie. To samodzielny demonstrator rev 1.0.5, używający fikcyjnych danych i zapisujący zmiany w pamięci lokalnej przeglądarki. Nie ma połączenia z iTech ani współdzielenia między urządzeniami."],["Jak utworzyć i przekazać request?","W Request Center wybierz + Request. Ustal zespół i osobę odpowiedzialną, oczekiwany rezultat, termin i etykiety. W szczegółach użyj Przyjmij, Zaproponuj termin, Przekieruj albo Odrzuć."],["Jak zamknąć temat?","W szczegółach wybierz Zakończ. Jeśli oznaczono potwierdzenie, temat przechodzi do Do potwierdzenia; zatwierdzenie wyniku następuje osobnym kliknięciem."],["Jak liczone jest zaawansowanie strategii?","Wkład = waga × postęp. Wagi bezpośrednich elementów powinny sumować się do 100%; przy niepełnych wagach wyświetlany jest tylko wynik częściowy. KPI rezultatu pozostaje niezależny."],["Jak liczone są koszty blokad?","Szacunek to liczba pełnych dni kalendarzowych od zgłoszenia blokady pomnożona przez koszt dzienny. Potwierdzony koszt jest osobnym polem. Brak danych nie jest zerem. ROI jest pokazywane wyłącznie przy dodatnim koszcie inwestycji i podanej korzyści."],["Skąd pochodzą RBG?","Z przykładowych norm kategorii. Zmień normy w Management Analytics → Reguły RBG. Bez normy szacunek pozostaje pusty; nie jest to czas rzeczywisty."],["Czy zależności zatrzymują pracę?","Wyświetlamy oczekiwanie oraz wpływ na dalsze tematy. Nie blokujemy automatycznie innych zmian statusu, zanim reguły biznesowe nie zostaną zatwierdzone."],["Jak działa wyszukiwanie podobnych zgłoszeń?","Porównuje słowa z tytułu, opisu, wyniku i etykiet. To prosta demonstracja podpowiedzi; podobieństwo nie oznacza potwierdzonego duplikatu."],["Jak zapisać przegląd?","W Management Review wybierz okres, zapisz migawkę i wracaj do niej później. Eksport JSON oraz drukowanie do PDF są dostępne lokalnie. Eksport PPT wymaga dalszej realizacji."],["Jak usunąć zadanie?","Twarde usuwanie nie jest dostępne. W wersji firmowej wyłączna rola administratora będzie mogła usuwać logicznie z zachowaniem historii; nie ma teraz modułu kont ani weryfikacji uprawnień."],["Gdzie zachowywane są dane?","W localStorage tej przeglądarki. Zapisz kopię JSON przez przycisk poniżej; czyszczenie danych witryny może usunąć lokalne zmiany. Nie przechowuj danych rzeczywistych."],["Jak wygląda integracja docelowa?","Niezależna aplikacja z linkiem z portalu, uwierzytelnianie iTech, wspólne dane, role i bezpieczna historia. W obecnym drafcie nie wdrożono tych mechanizmów."]];
 return head("FAQ i pomoc","Pomoc dostępna wtedy, gdy jest potrzebna.",btn("Eksport danych lokalnych","exportAll","","outline"))+'<div class="grid gridwide"><div class="card"><h2>Najczęstsze pytania</h2>'+qa.map(([q,a])=>'<details class="question"><summary>'+esc(q)+'</summary><p>'+esc(a)+'</p></details>').join("")+'</div><div><div class="card"><h2>Jak zacząć</h2><p>1. Utwórz testowy request.<br>2. Przyjmij go i rozpocznij pracę.<br>3. Powiąż z inicjatywą lub zależnością.<br>4. Zapisz rezultat i zobacz historię.</p>'+btn("Nowy request","new",attr("kind","request"),"")+'</div><div class="card section"><h2>O demonstratorze</h2><p>RKF MGMT OS • rev '+C.version+'</p><p>Fikcyjne dane. Zmiany lokalne. Brak logowania i wspólnej bazy.</p><p>Nie jest środowiskiem produkcyjnym.</p></div></div></div>';
}
let previousFocus=null;
function modal(title,body,foot=""){
 if($("overlay").hidden)previousFocus=document.activeElement;
 const m=V.modal,r=V.secret,visible=!!r&&(m?.id===r.parent||m?.parentId===r.parent&&(r.kind==="item"||m.actionId===r.action&&r.kind==="action"||m.decisionId===r.decision&&r.kind==="decision"))&&["detail","edit","transition","action","kanbanMove","decisionDetail","decisionEdit"].includes(m?.type);
 if(!visible)V.secret=null;
 const animate=visible&&r.animate;if(visible)r.animate=false;
 $("modal").innerHTML='<div class="modalhead"><h2>'+esc(title)+'</h2><div class="flex">'+(visible?btn("Ukryj treść","secretHide","","secret-hide small"):"")+btn("×","close",'aria-label="Zamknij okno"',"outline icon")+'</div></div><div class="modalbody '+(animate?"secret-reveal":"")+'">'+(animate?'<div class="secret-reveal-content">'+body+'</div><div class="secret-reveal-pixels" aria-hidden="true"></div>':body)+'</div>'+(foot?'<div class="modalfoot">'+foot+'</div>':"");
 translateTree($("modal"));$("overlay").hidden=false;document.body.style.overflow="hidden";setTimeout(()=>{let focus=$("modal").querySelector("input,textarea,select,button");focus?.focus();},0);
}
function closeModal(){V.secret=null;if($("overlay").hidden)return;$("overlay").hidden=true;$("modal").innerHTML="";V.modal=null;document.body.style.overflow="";previousFocus?.isConnected&&previousFocus.focus();}
function showItem(id){
 const x=item(id);if(!x)return;if(x.confidential&&!itemSecretOpen(x))return showMaskedItem(x);if(!x.confidential)V.secret=null;V.modal={type:"detail",id};
 let actions=active(x)&&x.status!=="review"&&x.status!=="blocked"?btn("Deleguj","transition",attr("id",id)+" "+attr("op","delegate"),"outline"):"";
 if(parked(x)&&[x.owner,x.author].includes(me().id))actions+=btn("Zaplanuj / deleguj","activatePark",attr("id",id),"");
 if(canPark(x))actions+=btn("Przenieś na parking","parkAsk",attr("id",id),"outline");
 if(x.status==="new"){actions+=btn("Przyjmij","transition",attr("id",id)+" "+attr("op","accept"),"")+btn("Zaproponuj termin","transition",attr("id",id)+" "+attr("op","date"),"outline")+btn("Przekieruj","transition",attr("id",id)+" "+attr("op","redirect"),"outline")+btn("Odrzuć","transition",attr("id",id)+" "+attr("op","reject"),"danger");}
 if(x.status==="accepted")actions+=btn("Rozpocznij","transition",attr("id",id)+" "+attr("op","start"),"");
 if(["accepted","in_progress"].includes(x.status))actions+=btn("Zgłoś blokadę","transition",attr("id",id)+" "+attr("op","block"),"danger")+btn("Eskaluj","transition",attr("id",id)+" "+attr("op","escalate"),"outline")+btn("Zakończ","transition",attr("id",id)+" "+attr("op","finish"),"");
 if(holdsBlock(x))actions+=btn("Odblokuj","transition",attr("id",id)+" "+attr("op","unblock"),"")+btn("Deleguj blokadę","transition",attr("id",id)+" "+attr("op","delegate"),"outline")+btn("Eskaluj","transition",attr("id",id)+" "+attr("op","escalate"),"danger");
 if(x.status==="blocked"&&!holdsBlock(x))actions+='<div class="approval">Blokada jest u '+esc(nameOf(blockHolder(x)))+'. Odblokowanie lub przekazanie należy do tej osoby.</div>';
 if(x.status==="review")actions+=btn("Potwierdź zamknięcie","transition",attr("id",id)+" "+attr("op","confirm"),"")+btn("Wróć do realizacji","transition",attr("id",id)+" "+attr("op","reopen"),"outline");
 if(["done","rejected"].includes(x.status))actions+=btn("Otwórz ponownie","transition",attr("id",id)+" "+attr("op","reopen"),"outline");
 const related=waiting(x);
 const body='<div class="flex between"><div class="flex">'+st(x)+pill(labelOf(x),"blue")+pill(x.priority,x.priority==="Krytyczny"?"red":"gray")+'</div>'+btn("♡ Kudos "+(x.kudos||0),"kudos",attr("id",id),"outline small")+'</div><div class="eyebrow section">'+esc(x.id)+'</div><h2 style="margin:3px 0 8px;line-height:1.2">'+esc(x.title)+'</h2><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x.description||"Brak opisu")+'</p><div>'+tags(x)+'</div><div class="grid grid2 section"><div class="mini-stat"><span class="fine">Odpowiedzialność</span><strong style="font-size:16px">'+esc(nameOf(x.owner))+'</strong><span class="fine">'+esc(x.team+" · "+x.role)+'</span><span class="fine">Od: '+esc(nameOf(x.author)+" · "+x.source)+(x.escalatedTo?" · Eskalacja: "+esc(nameOf(x.escalatedTo)):"")+'</span></div><div class="mini-stat"><span class="fine">Termin / plan</span><strong style="font-size:16px">'+fmtDate(x.due)+'</strong><span class="fine">Start: '+fmtDate(x.start)+'</span></div><div class="mini-stat"><span class="fine">Postęp</span><strong>'+cap(x.progress)+'%</strong>'+pp(x.progress)+'</div><div class="mini-stat"><span class="fine">Szacowane RBG</span><strong>'+fmtNum(estimate(x),1)+'</strong><span class="fine">'+esc(x.category)+' · norma demo</span></div></div>'+(x.status==="blocked"?'<div class="approval"><strong>Aktualny opiekun blokady: '+esc(nameOf(blockHolder(x)))+'</strong><div>'+esc(person(blockHolder(x))?.team||"")+' · '+esc(x.escalationNote||x.ownerNote)+'</div></div>':x.escalatedTo?'<div class="approval"><strong>Eskalacja → '+esc(nameOf(x.escalatedTo))+'</strong><div>'+esc(x.escalationNote||x.ownerNote)+'</div></div>':"")+(related.length?'<div class="approval">Oczekujące zależności: '+esc(related.map(t=>t.id).join(", "))+'</div>':"")+(x.goalId?'<div class="approval" style="background:#eff2ff;border-color:#dbe1ff;color:var(--blue)">Inicjatywa: '+esc([goal(x.goalId)?.team,goal(goal(x.goalId)?.parent)?.title,goal(x.goalId)?.title||x.goalId].filter(Boolean).join(" → "))+' · waga '+fmtNum(x.weight,1)+'%</div>':"")+(x.status==="blocked"?'<div class="grid grid2 section">'+metric("Czas blokady",blockedDays(x)+" dni",x.ownerNote||"Brak opisu","alert")+metric("Koszt szacowany",money(exposure(x)),x.dailyCost===null?"Brak ceny za dzień":money(x.dailyCost)+"/dzień","alert")+'</div>':"")+(x.impact||x.impactType||roi(x)!==null||x.actualCost!==null?'<div class="section"><h3>Wpływ biznesowy</h3><div class="small">'+esc(x.impact||"Nie określono")+' · '+esc(x.impactType||"Nie określono typu")+' · ROI: '+(roi(x)===null?"—":fmtNum(roi(x),1)+"%")+' · koszt potwierdzony: '+money(x.actualCost)+'</div></div>':"")+(x.result?'<div class="card section"><h3>Rezultat / oczekiwany efekt</h3><p style="white-space:pre-wrap">'+esc(x.result)+'</p></div>':"")+'<div class="actionline">'+actions+'</div>'+(!parked(x)?actionPlanPanel(x):'')+decisionPanel(x)+'<div class="panelhead section"><h3>Historia</h3><span class="fine">'+(x.events||[]).length+' zdarzeń</span></div><div class="audit">'+(x.events||[]).slice().reverse().map(e=>'<p><strong>'+esc((e.actor&&e.type!=="unblock"?nameOf(e.actor)+" · ":"")+e.text)+'</strong><small>'+esc(new Date(e.at).toLocaleString(locale()))+'</small></p>').join("")+'</div>';
 modal("Szczegóły tematu",body,(canPublishSecret(x)?btn("Zdejmij poufność","secretPublishAsk",attr("id",id),"outline"):"")+btn("Mapa zależności","openMap",attr("id",id),"outline")+btn("Edytuj","edit",attr("id",id),""));
}
function newItem(kind="task"){return{kind,title:"",description:"",result:"",team:me().team,source:me().team,author:me().id,owner:me().id,role:C.roles[0],priority:"Normalny",category:"Inne",labels:[],start:"",due:"",progress:0,weight:0,goalId:"",depends:[],confirmClose:false,blockedAt:null,dailyCost:null,actualCost:null,impact:"",impactType:"",investment:null,benefit:null,ownerNote:""};}
function inputLabel(label,name,value,type="text",extra=""){return '<label>'+esc(label)+'<input type="'+type+'" name="'+name+'" value="'+esc(value??"")+'" '+extra+'></label>';}
function selectLabel(label,name,options,selected){return '<label>'+esc(label)+'<select name="'+name+'">'+opt(options,selected)+'</select></label>';}
function parkingView(){
 const xs=S.items.filter(parked).filter(wanted).filter(x=>V.scope==="all"||x.owner===me().id).filter(x=>!V.query||[x.title,x.description,x.id,...(x.labels||[])].join(" ").toLowerCase().includes(V.query.toLowerCase()));
 return head("Parking · Giełda pomysłów","Tematy do rozważenia, bez zobowiązania terminowego.",btn("+ Na parking","parkingNew","",""))+'<div class="grid grid3">'+metric("Na parkingu",xs.length,"Bez aktywnego harmonogramu")+metric("Moje pomysły",xs.filter(x=>x.owner===me().id).length,"Możesz je uruchomić")+metric("Widoczne zespoły",new Set(xs.map(x=>x.team)).size,"Perspektywa współpracy")+'</div><div class="toolbar section">'+teamSelect()+'<select class="control" data-filter="scope" aria-label="Perspektywa">'+opt([["all","Wszyscy"],["mine","Moje tematy"]],V.scope)+'</select><input type="search" class="control" data-filter="query" placeholder="Filtruj tytuł, etykietę…" value="'+esc(V.query)+'"></div><div class="grid grid2">'+(xs.length?xs.map(x=>'<section class="card parking-card"><div class="flex between"><span class="fine">'+esc(x.id)+' · '+esc(nameOf(x.owner))+'</span>'+st(x)+'</div><h3><button class="linkbtn" data-open="'+esc(x.id)+'">'+esc(x.title)+'</button></h3><p class="small">'+esc(x.description||"Brak opisu")+'</p><div>'+tags(x)+'</div><div class="flex between section"><span class="fine">Bez terminu</span>'+btn("Otwórz temat","open",attr("id",x.id),"outline small")+'</div></section>').join(""):empty("Parking jest pusty"))+'</div>';
}
function canPark(x){return !!x&&active(x)&&["new","accepted","in_progress"].includes(x.status)&&[x.author,x.owner].includes(me().id)&&!x.escalatedTo&&!planActions(x).some(planActive)&&!decisionRequests(x).some(d=>["pending","returned"].includes(d.status))&&!depsAfter(x.id).some(active);}
function parkAsk(id){
 const x=item(id);if(!canPark(x)||x.confidential&&!itemSecretOpen(x))return;
 V.modal={type:"parkAsk",id};modal("Przenieść na parking?",'<p>Temat zniknie z aktywnego planu, a jego terminy zostaną wyczyszczone. Historia i powiązania pozostaną.</p><p class="fine">Waga tematu nie jest liczona do aktywnego celu, dopóki nie wróci do realizacji.</p>',btn("Anuluj","open",attr("id",id),"outline")+btn("Przenieś na parking","parkYes",attr("id",id),""));
}
function parkSave(id){
 const x=item(id);if(V.modal?.type!=="parkAsk"||V.modal.id!==id||!canPark(x))return;
 log(x,"Przeniesiono na parking · "+(x.start||"—")+" → "+(x.due||"—"));x.status="parked";x.parkedAt=now();x.start="";x.due="";V.secret=null;persist();render();showItem(id);toast("Temat na parkingu");
}
function routingCards(selected){
 const opts=[["self","Zostaw u siebie","Samodzielna realizacja; termin opcjonalny."],["delegate","Deleguj z terminem","Wybierz osobę i termin realizacji."],["park","Parking","Zapisz pomysł bez planowania."]];
 return '<fieldset class="full route-field"><legend>Co robimy z tematem?</legend><div class="route-cards">'+opts.map(([key,title,desc])=>'<label class="route-card"><input type="radio" name="destination" value="'+key+'" '+(selected===key?"checked":"")+'><span><b>'+title+'</b><small>'+desc+'</small></span></label>').join("")+'</div></fieldset>';
}
function syncItemRoute(f){
 if(!f?.elements?.destination||!f.querySelector)return;
 const v=f.elements.destination.value,other=v==="delegate",park=v==="park";
 const who=f.querySelector("#routingOwner"),dates=f.querySelector("#routingDates");if(who)who.hidden=!other;if(dates)dates.hidden=park;
 for(const k of ["team","owner"])if(f.elements[k])f.elements[k].disabled=!other;
 f.elements.due.required=other;f.elements.start.disabled=park;f.elements.due.disabled=park;
 const add=document.querySelector('[form="itemForm"][value="addAction"]');if(add)add.hidden=park;
}
function showEdit(id,kind,forceRoute=""){
 const isNew=!id,x=isNew?newItem(kind):item(id);if(!x)return;if(x.confidential&&!itemSecretOpen(x))return showMaskedItem(x);if(!x.confidential)V.secret=null;
 const routing=isNew||parked(x);if(!isNew&&parked(x)&&![x.author,x.owner].includes(me().id))return showItem(id);
 const dest=forceRoute||(kind==="request"&&isNew?"delegate":parked(x)?"park":"self");
 V.modal={type:"edit",id:id||null,kind:x.kind,routing};
 const ga=[["","Bez powiązania"],...S.goals.filter(g=>g.type==="initiative").map(g=>[g.id,g.team+" · "+g.id+" · "+g.title])];
 const secret='<div class="full secret-setting"><label><input type="checkbox" name="confidential" '+(x.confidential?"checked disabled":"")+'> <span>Temat poufny</span></label>'+(x.confidential?'<div class="fieldnote">'+(canPublishSecret(x)?"Aby upublicznić temat, wybierz Zdejmij poufność w szczegółach tematu.":"Tylko autor może zdjąć poufność.")+'</div>':"")+'</div>';
 const title='<label class="full">Tytuł *<input name="title" value="'+esc(x.title)+'" maxlength="160" required placeholder="Co trzeba osiągnąć?"></label><label class="full">Opis / potrzeba<textarea name="description" maxlength="3000" placeholder="Cel, kontekst i oczekiwany rezultat">'+esc(x.description)+'</textarea><div id="similarHints"></div></label>';
 const owner='<div class="full formgrid" id="routingOwner" '+(routing&&dest!=="delegate"?"hidden":"")+'>'+selectLabel("Zespół odpowiedzialny","team",C.teams,x.team)+selectLabel("Osoba odpowiedzialna","owner",routing?[["","Wybierz osobę…"],...optionsFor(x.team)]:optionsFor(x.team),routing&&dest==="delegate"?"":x.owner)+'</div>';
 const dates='<div class="full formgrid" id="routingDates" '+(routing&&dest==="park"?"hidden":"")+'>'+inputLabel("Planowany start","start",x.start,"date")+inputLabel("Termin","due",x.due,"date",routing&&dest==="delegate"||!routing&&active(x)&&x.author!==x.owner?"required":"")+'</div>';
 const extras='<details class="full form-fold"><summary>Ustawienia dodatkowe</summary><div class="formgrid section">'+selectLabel("Typ","kind",Object.entries(C.kinds),x.kind)+selectLabel("Priorytet","priority",C.priorities,x.priority)+selectLabel("Rola odpowiedzialna","role",C.roles,x.role)+selectLabel("Kategoria (norma RBG)","category",Object.keys(C.categories),x.category)+inputLabel("Postęp (%)","progress",x.progress,"number",'min="0" max="100" step="1" '+(["done","review"].includes(x.status)?"readonly":""))+inputLabel("Waga względem inicjatywy (%)","weight",x.weight,"number",'min="0" max="100" step="0.5"')+'<label class="full">Powiązanie strategiczne<select name="goalId">'+opt(ga,x.goalId)+'</select></label><label class="full">Etykiety — oddziel przecinkiem<input name="labels" value="'+esc((x.labels||[]).join(", "))+'" placeholder="Istniejąca lub nowa etykieta"><div class="label-editor">'+publicLabels().map(t=>'<button type="button" class="chipbutton" data-action="labeladd" data-label="'+esc(t)+'">+ '+esc(t)+'</button>').join("")+'</div></label><label class="full">Warunki wstępne / zależności<select name="depends" multiple class="selectmulti">'+S.items.filter(y=>y.id!==x.id).map(y=>'<option value="'+esc(y.id)+'" '+((x.depends||[]).includes(y.id)?"selected":"")+'>'+esc(y.id+" — "+publicTitle(y))+'</option>').join("")+'</select></label><label class="full">Oczekiwany lub osiągnięty rezultat<textarea name="result" maxlength="3000">'+esc(x.result)+'</textarea></label><label class="full"><input type="checkbox" name="confirmClose" '+(x.confirmClose?"checked":"")+'> Wymagaj potwierdzenia rezultatu przy zamknięciu</label></div></details>';
 const finance='<details class="full form-fold"><summary>Wpływ i wartość biznesowa (opcjonalnie)</summary><div class="formgrid section">'+selectLabel("Skala zagrożenia","impact",["","Projekt","Zespół","Dział","Dywizja","Firma"],x.impact)+selectLabel("Rodzaj wpływu","impactType",["","Finanse","Termin","Jakość","Klient","Finanse i termin","Inne"],x.impactType)+inputLabel("Szacowany koszt blokady / dzień (zł)","dailyCost",x.dailyCost,"number",'min="0" step="0.01"')+inputLabel("Potwierdzony koszt blokady (zł)","actualCost",x.actualCost,"number",'min="0" step="0.01"')+inputLabel("Koszt inwestycji (zł)","investment",x.investment,"number",'min="0" step="0.01"')+inputLabel("Szacowana korzyść (zł)","benefit",x.benefit,"number",'min="0" step="0.01"')+'<label class="full">Uzasadnienie / informacja dodatkowa<textarea name="ownerNote" maxlength="2000">'+esc(x.ownerNote)+'</textarea></label></div></details>';
 const fields='<form id="itemForm" class="formgrid">'+(routing?routingCards(dest):"")+title+secret+owner+dates+extras+finance+'<div class="error full" id="formError" role="alert"></div></form>';
 modal(isNew?"Nowy temat":"Edytuj "+x.id,fields,btn("Anuluj","close","","outline")+'<button class="btn outline" type="submit" form="itemForm" value="addAction" '+(dest==="park"&&routing?"hidden":"")+'>Zapisz i dodaj działanie</button><button class="btn" type="submit" form="itemForm">Zapisz temat</button>');syncItemRoute($("itemForm"));updateHints();
}

function updateHints(){const f=$("itemForm"),h=$("similarHints");if(!f||!h)return;let q=f.elements.title.value+" "+f.elements.description.value;if(q.trim().length<5){h.innerHTML="";return;}let hit=similar(q,V.modal?.id||"",3);h.innerHTML=hit.length?'<div class="approval" style="display:block"><b>Podobne tematy — sprawdź przed utworzeniem:</b><div style="margin-top:5px">'+hit.map(x=>'<div class="fine" style="padding:4px 0">'+esc(x.id+" · "+x.title)+" "+st(x)+(x.result?'<br>'+esc(x.result.slice(0,200)):"")+'</div>').join("")+'</div></div>':"";}
function hasCycle(id,depends){function reachable(i,seen=new Set()){if(i===id)return true;if(seen.has(i))return false;seen.add(i);return(item(i)?.depends||[]).some(z=>reachable(z,seen));}return depends.some(d=>reachable(d));}
function saveItem(f,withAction=false){
 const old=V.modal?.id?item(V.modal.id):null,data=new FormData(f),read=k=>String(data.get(k)||"").trim(),depends=data.getAll("depends").map(String),err=$("formError");
 if(old?.confidential&&!itemSecretOpen(old))return showMaskedItem(old);
 if(!read("title")){err.textContent="Wpisz tytuł.";return;}
 if(read("start")&&read("due")&&read("start")>read("due")){err.textContent="Termin nie może być przed planowanym startem.";return;}
 if(old&&hasCycle(old.id,depends)){err.textContent="Ta zależność tworzy cykl. Wybierz inny temat.";return;}
 const labels=[...new Set(read("labels").split(",").map(x=>x.trim()).filter(Boolean))].slice(0,25).map(x=>x.slice(0,60));
 const payload={};for(const k of ["kind","title","description","result","team","source","role","priority","category","start","due","goalId","impact","impactType","ownerNote"])payload[k]=read(k);
 const routing=V.modal?.routing===true, dest=routing?read("destination"):"";
 if(routing&&!["self","delegate","park"].includes(dest)){err.textContent="Wybierz sposób obsługi tematu.";return;}
 if(routing&&!["delegate"].includes(dest)){payload.owner=me().id;payload.team=me().team;}else payload.owner=read("owner");
 if(dest==="delegate"&&(payload.owner===me().id||!payload.due)||!routing&&old&&active(old)&&payload.owner!==old.author&&!payload.due){err.textContent="Wybierz inną osobę oraz termin delegowanego zadania.";return;}
 if(dest==="park"){payload.start="";payload.due="";}else if(payload.due&&!payload.start)payload.start=iso();
 if(payload.start&&payload.due&&payload.start>payload.due){err.textContent="Termin nie może być przed planowanym startem.";return;}
 payload.source=old?old.source:me().team;
 if(person(payload.owner)?.team!==payload.team){err.textContent="Wybierz osobę z tego zespołu.";return;}
 for(const k of ["dailyCost","actualCost","investment","benefit"])payload[k]=num(read(k));
 payload.progress=old&&["done","review"].includes(old.status)?100:cap(read("progress"));payload.weight=payload.goalId?cap(read("weight")):0;payload.labels=labels;payload.depends=depends;payload.confirmClose=data.has("confirmClose");if(old?.confidential||data.has("confidential"))payload.confidential=true;
 let x;
 if(old){x=old;let changes=Object.keys(payload).filter(k=>JSON.stringify(payload[k])!==JSON.stringify(old[k]));const labelsMap={owner:"osobę odpowiedzialną",title:"tytuł",description:"opis",result:"rezultat",team:"zespół",source:"zgłaszający",role:"rola",priority:"priorytet",category:"kategoria",start:"start",due:"termin",goalId:"cel",progress:"postęp",weight:"waga",labels:"etykiety",depends:"zależności",confirmClose:"potwierdzenie",dailyCost:"koszt dzienny",actualCost:"koszt potwierdzony",investment:"inwestycja",benefit:"korzyść",impact:"skala",impactType:"rodzaj wpływu",ownerNote:"uzasadnienie",kind:"typ",confidential:"poufność"};for(const k of changes){let a=Array.isArray(old[k])?old[k].join(", "):old[k]??"—",b=Array.isArray(payload[k])?payload[k].join(", "):payload[k]??"—";if(k==="owner"){a=nameOf(a);b=nameOf(b)}log(x,"Zmieniono "+(labelsMap[k]||k)+": "+String(a).slice(0,500)+" → "+String(b).slice(0,500));}Object.assign(x,payload);if(routing&&parked(x)&&dest!=="park"){x.status=dest==="delegate"?"new":"accepted";x.acceptedAt=dest==="self"?now():null;x.parkedAt=null;log(x,dest==="delegate"?"Uruchomiono z parkingu i delegowano":"Uruchomiono z parkingu");}}
 else{let prefix={task:"T",request:"R",decision:"D",idea:"I"}[payload.kind]||"T";let max=Math.max(112,...S.items.map(x=>Number(x.id.split("-")[1])||0));x={...newItem(payload.kind),...payload,id:prefix+"-"+(max+1),status:dest==="park"?"parked":dest==="self"?"accepted":"new",createdAt:now(),acceptedAt:dest==="self"?now():null,parkedAt:dest==="park"?now():null,completedAt:null,kudos:0,events:[]};log(x,dest==="park"?"Dodano na parking":dest==="self"?"Utworzono i przypisano do siebie":"Utworzono temat dla "+nameOf(x.owner));S.items.unshift(x);}
 if(!x.confidential)for(const l of labels)if(!S.labels.includes(l))S.labels.push(l);
 V.secret=null;persist();render();if(withAction&&!x.confidential&&!parked(x))actionForm(x.id);else showItem(x.id);toast(old?"Zapisano zmiany":"Utworzono "+x.id);
}
function showTransition(id,op,boardMove=null){
 const x=item(id);if(!x)return;if(x.confidential&&!itemSecretOpen(x))return showMaskedItem(x);
 if(x.status==="blocked"&&["delegate","escalate","unblock"].includes(op)&&!holdsBlock(x)){toast("Blokada jest u "+nameOf(blockHolder(x)));return;}
 V.modal={type:"transition",id,op,boardMove};
 const titles={delegate:x.status==="blocked"?"Delegowanie blokady":"Delegowanie tematu",accept:"Przyjęcie odpowiedzialności",start:"Rozpoczęcie realizacji",date:"Propozycja nowego terminu",redirect:"Przekierowanie requestu",reject:"Odrzucenie requestu",block:"Zgłoszenie blokady",escalate:"Eskalacja tematu",finish:"Zakończenie realizacji",confirm:"Potwierdzenie rezultatu",unblock:"Usunięcie blokady",reopen:"Ponowne otwarcie"};
 if(["accept","start","confirm"].includes(op)){applyTransition(x,op,{});return;}
 let extra="";
 if(op==="date")extra=inputLabel("Proponowany termin","due",x.due,"date","required");
 if(["redirect","delegate"].includes(op)&&x.status!=="blocked")extra=selectLabel("Przekaż do","recipient",people.filter(p=>p.id!==x.owner).map(p=>[p.id,p.team+" · "+p.name+" · "+p.title]),members(x.team).find(p=>p.id!==x.owner)?.id)+inputLabel("Termin realizacji","due",x.due,"date","required");
 if(op==="escalate"||(op==="delegate"&&x.status==="blocked")){
  const choices=people.filter(p=>p.id!==me().id);
  extra='<label class="full">'+(op==="delegate"?"Nowy opiekun blokady *":"Adresat eskalacji *")+'<select required name="recipient"><option value="" selected disabled>Wybierz osobę…</option>'+C.teams.map(team=>'<optgroup label="'+esc(team)+'">'+opt(choices.filter(p=>p.team===team).map(p=>[p.id,p.name+" · "+p.title]),"")+'</optgroup>').join("")+'</select></label><div class="full fine">Przekazuje: '+esc(me().name)+(x.status==="blocked"?" · Aktualny opiekun blokady: "+esc(nameOf(blockHolder(x))):x.escalatedTo?" · Obecny adresat: "+esc(nameOf(x.escalatedTo)):"")+'</div>';
 }
 if(op==="unblock"){
  const p=me();
  extra='<div class="full mini-stat"><span class="fine">Decyzję o odblokowaniu podejmuje</span><strong style="font-size:16px">'+esc(p.name)+'</strong><span class="fine">'+esc(p.team+" · "+p.title)+' · aktywny profil</span></div>';
 }
 if(op==="block")extra=inputLabel("Szacowany koszt dzienny (zł, opcjonalnie)","dailyCost",x.dailyCost,"number",'min="0" step="0.01"');
 const noteLabel=op==="escalate"?"Czego oczekujesz od adresata i dlaczego? *":op==="finish"?"Rezultat / dowód wykonania *":op==="unblock"?"Jak usunięto blokadę? *":op==="reopen"?"Powód ponownego otwarcia *":"Uzasadnienie / informacja *";
 modal(titles[op]||op,'<p class="small muted">'+esc(x.id+" · "+x.title)+'</p><form id="transitionForm" class="formgrid">'+extra+'<label class="full">'+esc(noteLabel)+'<textarea name="note" required maxlength="2000" '+(op==="finish"?'':'placeholder="Krótko wskaż powód, potrzebę lub wynik"')+'>'+esc(op==="finish"?x.result:"")+'</textarea></label><div id="formError" class="error full" role="alert"></div></form>'+((op==="finish"&&x.confirmClose)?'<div class="approval">Temat trafi do potwierdzenia rezultatu.</div>':""),btn("Anuluj","open",attr("id",id),"outline")+'<button type="submit" form="transitionForm" class="btn">Potwierdź</button>');
}
function applyTransition(x,op,d){
 if(x.confidential&&!itemSecretOpen(x))return showMaskedItem(x);
 const t=now(),before=x.status,note=String(d.note||"").trim();
 const allowed={delegate:["new","accepted","in_progress","blocked"],accept:["new"],start:["accepted"],date:["new"],redirect:["new"],reject:["new"],block:["accepted","in_progress"],escalate:["accepted","in_progress","blocked"],finish:["accepted","in_progress"],confirm:["review"],unblock:["blocked"],reopen:["review","done","rejected"]};
 if(!allowed[op]?.includes(x.status)){toast("Niedozwolona zmiana w bieżącym statusie");return;}
 if(x.status==="blocked"&&["delegate","escalate","unblock"].includes(op)&&!holdsBlock(x)){toast("Blokadą zarządza "+nameOf(blockHolder(x)));return;}
 switch(op){
 case "accept":x.status="accepted";x.acceptedAt=x.acceptedAt||t;log(x,"Przyjęto odpowiedzialność");break;
 case "start":x.status="in_progress";log(x,"Rozpoczęto realizację");break;
 case "date":if(!d.due||d.due<x.start){$("formError").textContent="Proponowany termin nie może być przed startem.";return;}log(x,"Propozycja terminu "+x.due+" → "+d.due+": "+note);x.due=d.due;break;
 case "delegate":case "redirect":{
  const p=person(d.recipient);if(!p)return;
  if(x.status==="blocked"){
   const from=blockHolder(x);
   if(p.id===from||!note){$("formError").textContent="Wybierz nowego opiekuna i podaj powód.";return;}
   x.escalatedTo=p.id;x.escalatedBy=me().id;x.escalatedAt=t;x.escalationNote=note;
   x.events.push({at:t,actor:me().id,type:"blockTransfer",from,recipient:p.id,text:"Delegowano blokadę: "+nameOf(from)+" → "+p.name+" · "+note});
  }else{const due=d.due||x.due;if(!validDate(due)||due<(x.start||iso())){$("formError").textContent="Ustal poprawny termin realizacji.";return;}log(x,"Przekazano: "+nameOf(x.owner)+" → "+p.name+" · "+note);x.team=p.team;x.owner=p.id;x.due=due;x.start=x.start||iso();}
  break;
 }
 case "reject":x.status="rejected";log(x,"Odrzucono: "+note);break;
 case "block":x.status="blocked";x.blockedAt=t;if(!x.escalatedTo){x.escalationNote="";x.escalatedBy=null;x.escalatedAt=null;}x.ownerNote=note;x.dailyCost=num(d.dailyCost);log(x,"Zgłoszono blokadę: "+note+(x.dailyCost===null?"":"; koszt szac. "+money(x.dailyCost)+"/dzień"));break;
 case "escalate":{
  const receiver=person(d.recipient);
  if(!receiver||receiver.id===me().id||!note){$("formError").textContent="Wybierz adresata i opisz oczekiwaną decyzję.";return;}
  const from=x.status==="blocked"?blockHolder(x):x.escalatedTo||x.owner;
  x.escalatedTo=receiver.id;x.escalationNote=note;x.escalatedAt=t;x.escalatedBy=me().id;
  x.events.push({at:t,actor:me().id,type:"escalation",from,recipient:receiver.id,text:"Eskalacja: "+nameOf(from)+" → "+receiver.name+" ("+receiver.team+"): "+note});break;
 }
 case "finish":x.escalatedTo=null;x.progress=100;x.result=note;if(x.confirmClose){x.status="review";log(x,"Przekazano rezultat do potwierdzenia: "+note);}else{x.status="done";x.completedAt=t;log(x,"Zakończono: "+note);}break;
 case "confirm":x.status="done";x.progress=100;x.completedAt=t;log(x,"Potwierdzono rezultat i zamknięcie");break;
 case "unblock":{
  const approver=me();
  if(!note){$("formError").textContent="Opisz sposób usunięcia blokady.";return;}
  const n=blockedDays(x),cost=exposure(x),entry={start:x.blockedAt,end:t,dailyCost:x.dailyCost,estimatedCost:cost,actualCost:x.actualCost,result:note,decisionMaker:approver.id,decisionMakerName:approver.name,recordedBy:me().id,recordedByName:me().name,blockHolder:blockHolder(x),blockHolderName:nameOf(blockHolder(x)),escalatedTo:x.escalatedTo||null};
  (x.blockHistory||(x.blockHistory=[])).push(entry);
  x.events.push({at:t,actor:me().id,type:"unblock",decisionMaker:approver.id,blockHolder:entry.blockHolder,escalatedTo:entry.escalatedTo,text:"Odblokowano · decyzja: "+approver.name+" ("+approver.team+") · "+n+" dni · koszt szac. "+money(cost)+" · "+note});
  x.escalatedTo=null;x.escalationNote="";x.escalatedBy=null;x.escalatedAt=null;x.status="in_progress";x.blockedAt=null;break;
 }
 case "reopen":x.status=before==="rejected"?"new":"in_progress";x.completedAt=null;log(x,"Ponownie otwarto: "+note);break;
 }
 const move=V.modal?.boardMove;
 if(move){placeOrder(x,move.key,x.status,move.before);closeModal();V.modal=null;persist();render();toast("Przeniesiono kartę");}
 else{persist();render();showItem(x.id);toast("Zapisano zdarzenie");}
}
function showGoalEdit(id){
 let g=id?goal(id):{type:"initiative",title:"",desc:"",start:iso(),due:iso(90),team:V.department==="all"?me().team:V.department,parent:"",weight:0,kpi:"",current:null,target:null,unit:""};if(!g)return;V.modal={type:"goal",id:id||null};
 const parents=[["","Brak celu nadrzędnego"],...S.goals.filter(x=>x.id!==id).map(x=>[x.id,x.id+" · "+x.title+" ("+C.goals[x.type]+")"])];
 modal(id?"Edytuj "+id:"Nowy cel lub inicjatywa",'<form id="goalForm" class="formgrid"><label class="full">Nazwa celu / inicjatywy *<input name="title" required maxlength="160" value="'+esc(g.title)+'"></label>'+inputLabel("Od","start",g.start,"date","required")+inputLabel("Do","due",g.due,"date","required")+selectLabel("Poziom","type",Object.entries(C.goals),g.type)+selectLabel("Zespół","team",["Cała organizacja",...C.teams],g.team)+'<label class="full">Cel nadrzędny<select name="parent">'+opt(parents,g.parent)+'</select></label>'+inputLabel("Waga względem celu nadrzędnego (%)","weight",g.weight,"number",'min="0" max="100" step="0.5"')+inputLabel("Jednostka KPI","unit",g.unit,"text",'maxlength="40"')+'<label class="full">Opis celu<textarea name="desc" maxlength="1500">'+esc(g.desc)+'</textarea></label><label class="full">Nazwa niezależnego KPI<input name="kpi" maxlength="160" value="'+esc(g.kpi)+'"></label>'+inputLabel("Wartość bieżąca KPI","current",g.current,"number",'step="any"')+inputLabel("Wartość docelowa KPI","target",g.target,"number",'step="any"')+'<div id="formError" class="error full" role="alert"></div></form><p class="fine">Wagi porównujemy wyłącznie w ramach bezpośrednio nadrzędnego celu.</p>',btn("Anuluj","close","","outline")+'<button class="btn" type="submit" form="goalForm" value="addAction">Zapisz i dodaj działanie</button><button class="btn" type="submit" form="goalForm">Zapisz cel</button>');
}
function saveGoal(f,withAction=false){
 const data=new FormData(f),read=k=>String(data.get(k)||"").trim(),id=V.modal?.id||null,old=id?goal(id):null,p=goal(read("parent")),type=read("type"),err=$("formError");
 if(!read("title")){err.textContent="Wpisz nazwę celu.";return;}
 if((p&&(type==="company"||type==="team"&&p.type!=="company"||type==="initiative"&&p.type!=="team"))||(!p&&read("parent"))){err.textContent="Dobierz właściwy poziom: firma → dział → inicjatywa.";return;}
 if(old&&(S.goals.some(x=>x.parent===id&&(x.type==="team"&&type!=="company"||x.type==="initiative"&&type!=="team"))||S.items.some(x=>x.goalId===id)&&type!=="initiative")){err.textContent="Najpierw uporządkuj istniejące powiązania z niższymi poziomami.";return;}
 if(!read("start")||read("start")>read("due")){err.textContent="Sprawdź zakres dat.";return;}
 let a={};for(const k of ["start","due","type","title","desc","team","parent","kpi","unit"])a[k]=read(k);if(type==="company")a.team="Cała organizacja";else if(p&&type==="initiative")a.team=p.team;else if(a.team==="Cała organizacja"){err.textContent="Wybierz dział.";return;}
 if(old&&type==="team")S.goals.filter(g=>g.parent===id).forEach(g=>g.team=a.team);
 a.weight=cap(read("weight"));a.current=num(read("current"));a.target=num(read("target"));
 let saved=old;if(old){Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(old[k])).forEach(k=>log(old,"Zmieniono "+k+": "+String(old[k]??"—")+" → "+String(a[k]??"—")));Object.assign(old,a);}else{let id="G-"+String(Math.max(0,...S.goals.map(x=>Number(x.id.split("-")[1])||0))+1).padStart(2,"0");let x={id,...a,events:[]};log(x,"Utworzono cel");S.goals.push(x);saved=x;}
 persist();closeModal();render();if(withAction&&saved)actionForm(saved.id);toast("Zapisano cel");
}
function showRules(){
 V.modal={type:"rules"};modal("Reguły demonstracyjne RBG",'<p class="small muted">Puste pole oznacza brak podstaw do szacowania. Ustalona norma zostanie zastosowana automatycznie do wszystkich tematów danej kategorii.</p><form id="rulesForm" class="formgrid">'+Object.keys(C.categories).map(k=>inputLabel(k+" (RBG)",k,S.settings.estimateRules[k],"number",'min="0" step="0.5"')).join("")+'</form>',btn("Anuluj","close","","outline")+'<button class="btn" type="submit" form="rulesForm">Zapisz normy</button>');
}
function ganttPrintModel(track){
 const items=S.items.map(x=>publicItem(x)),deps=timelineDependencyIndex(items),strategic=track==="strategic";
 let rows,range,subtitle;
 const signals=x=>{const info=deps.get(x.id);return info?{open:info.open,waiting:info.waiting,prior:(x.depends||[]).join(", ")}:null;};
 if(strategic){
  const d=strategicTimelineModel(items);range=d;
  subtitle=[bi("Dział","Department")+": "+(V.department==="all"?bi("Wszystkie działy","All departments"):l10n(V.department)),bi("Horyzont","Horizon")+": "+Math.round(d.span/7)+" "+bi("tyg.","weeks"),V.fold.size?bi("Zgodnie z rozwinięciem hierarchii","As expanded in the hierarchy"):bi("Rozwinięte cele i zadania","Expanded goals and tasks")];
  rows=d.list.map(([g,level])=>{const task=!!g.kind,gp=task?null:goalProgress(g.id,new Set(),{items,goals:S.goals});return {id:g.id,title:g.title,info:task?nameOf(g.owner)+" · "+l10n(g.role||"—")+" · "+l10n(g.team||"—"):l10n(g.team)+" · "+l10n(C.goals[g.type]),state:task?l10n(status(g)[0]):l10n(C.goals[g.type]),kind:task?g.status:g.type,start:g.start,end:g.due,progress:task?cap(g.progress):gp.valid?fmtNum(gp.progress,1):null,level,signals:task?signals(g):null};});
 }else{
  const d=workTimelineModel(items);range=d;
  const groups={team:bi("Zespół","Team"),role:bi("Rola","Role"),owner:bi("Osoba","Person"),none:bi("Brak","None")};
  const filters={all:bi("Wszystkie tematy","All items"),related:bi("Z powiązaniami","With dependencies"),impact:bi("Wpływ na otwarte tematy","Impact on open items"),waiting:bi("Oczekujące na warunki","Waiting for prerequisites"),standalone:bi("Bez powiązań","No dependencies")};
  const sorts={start:bi("Data rozpoczęcia","Start date"),impact:bi("Największy wpływ","Greatest impact"),network:bi("Kolejność zależności","Dependency order")};
  subtitle=[bi("Zespół","Team")+": "+(V.team==="all"?bi("Wszystkie zespoły","All teams"):l10n(V.team)),bi("Grupowanie","Grouping")+": "+groups[V.ganttGroup],bi("Zależności","Dependencies")+": "+filters[V.ganttDeps],bi("Sortowanie","Sort")+": "+sorts[V.ganttSort],bi("Sieć","Network")+": "+(V.ganttFocus==="all"?bi("Wszystkie","All"):V.ganttFocus)];
  rows=d.xs.map(x=>({id:x.id,title:x.title,info:nameOf(x.owner)+" · "+l10n(x.role||"—")+" · "+l10n(x.team||"—"),state:l10n(status(x)[0]),kind:x.status,start:d.actualStart(x),end:d.actualEnd(x),progress:cap(x.progress),level:0,signals:signals(x),group:V.ganttGroup==="owner"?nameOf(x.owner):V.ganttGroup==="none"?"":l10n(x[V.ganttGroup]||"")}));
 }
 return {track,strategic,start:range.start,end:range.end,span:range.span,subtitle,rows};
}
function ganttPrintHtml(m){
 const {start,end,span,rows,subtitle,strategic}=m,pos=d=>(parseDay(d)-parseDay(start))/86400000/span*100;
 const fmt=d=>d?fmtDate(d):"—",today=pos(iso()),todayLine=today>=0&&today<100?'<i class="pdf-today" style="left:'+today+'%"></i>':"";
 const axis=Array.from({length:8},(_,i)=>'<span>'+esc(shortDate(new Date(parseDay(start)+i*span/8*86400000).toISOString().slice(0,10)))+'</span>').join("");
 const colors={new:"#9aa8bf",accepted:"#6181c9",in_progress:"#263de8",blocked:"#bd3551",review:"#d99516",done:"#16834e",rejected:"#636c7a",parked:"#bdc4d2",company:"#0f1757",team:"#263de8",initiative:"#5a71ba"};
 const caption=strategic?bi("Gantt · Strategia i cele","Gantt · Strategy and objectives"):bi("Gantt · Harmonogram zespołów","Gantt · Team Timeline");
 const legend=reviewLegend((strategic?[["company",bi("Cel firmy","Company objective")],["team",bi("Cel zespołu","Team objective")],["initiative",bi("Inicjatywa","Initiative")]]:[]).concat([["in_progress",bi("W realizacji","In progress")],["accepted",bi("Przyjęte","Accepted")],["new",bi("Nowe","New")],["blocked",bi("Zablokowane","Blocked")],["review",bi("Do potwierdzenia","Awaiting confirmation")],["done",bi("Zakończone","Completed")]]).map(([k,t])=>[t,colors[k]]));
 const body=rows.map((r,i)=>{
  const left=cap(pos(r.start)),right=cap(pos(r.end)+100/span),dates=r.start&&r.end;
  const mark=dates&&right>left?'<div class="pdf-bar" style="left:'+left+'%;width:'+Math.min(100-left,Math.max(1,right-left))+'%;--pdf-bar:'+(colors[r.kind]||"#9aa8bf")+'"><i style="width:'+cap(r.progress)+'%"></i></div>':dates?'<span class="pdf-outside">'+(r.end<start?bi("Przed okresem","Before range"):bi("Po okresie","After range"))+'</span>':'<span class="pdf-outside">'+bi("Bez harmonogramu","Unscheduled")+'</span>';
  const signal=r.signals&&(r.signals.open||r.signals.waiting||r.signals.prior)?'<div class="pdf-deps">'+esc("↗ "+r.signals.open+" · ↤ "+r.signals.waiting)+(r.signals.prior?' · '+esc(bi("Warunki: ","Prerequisites: ")+r.signals.prior):"")+'</div>':"";
  return '<tr class="pdf-gantt-row"><td><div class="pdf-row-label" style="padding-left:'+Math.min(r.level*9,45)+'px"><div class="pdf-row-id">'+esc(r.id+" · "+(r.group?r.group+" · ":"")+r.state)+'</div><b>'+esc(r.title)+'</b><div class="pdf-row-info">'+esc(r.info)+'</div><div class="pdf-row-dates">'+esc(fmt(r.start)+" – "+fmt(r.end))+' · '+esc(r.progress===null?"—":r.progress+"%")+'</div>'+signal+'</div></td><td><div class="pdf-time">'+todayLine+mark+'</div></td></tr>';
 }).join("");
 return '<table class="pdf-gantt-table"><colgroup><col style="width:39%"><col style="width:61%"></colgroup><thead><tr><th colspan="2"><div class="pdf-report-head"><div class="pdf-brand"><img src="favicon.png?v=1" alt=""><span>RKF MGMT OS</span><small>REV '+esc(C.version)+'</small></div><div class="pdf-head-line"><h1>'+esc(caption)+'</h1><b>'+esc(fmtDate(start)+" – "+fmtDate(end))+'</b></div><div class="pdf-filter-line">'+subtitle.map(s=>'<span>'+esc(s)+'</span>').join("")+'</div><div class="pdf-legend-row">'+legend+'<small>'+rows.length+' '+bi("pozycji","items")+' · '+bi("Dane demo","Demo data")+'</small></div><div class="pdf-explain">'+bi("↗ otwarte zależne · ↤ niespełnione warunki · pomarańczowa linia: dzisiaj · poufna treść ukryta","↗ open dependents · ↤ unmet prerequisites · orange line: today · confidential content masked")+'</div></div></th></tr><tr class="pdf-axis-row"><th>'+bi("Temat / rola / zależności","Item / role / dependencies")+'</th><th><div class="pdf-axis">'+axis+'</div></th></tr></thead><tbody>'+(body||'<tr><td colspan="2">'+esc(bi("Brak pozycji dla wybranych filtrów","No items for the selected filters"))+'</td></tr>')+'</tbody></table>';
}
function clearGanttPrint(){if(ganttPrintCleanup)ganttPrintCleanup();}
function printGantt(track){
 clearGanttPrint();
 const model=ganttPrintModel(track);
 document.getElementById("ganttPrintRoot")?.remove();
 const root=document.createElement("section");root.id="ganttPrintRoot";root.className="gantt-pdf-root";root.innerHTML=ganttPrintHtml(model);document.body.appendChild(root);
 const oldTitle=document.title;document.title="RKF_MGMT_OS_Gantt_"+model.start+"_"+model.end;
 document.body.classList.add("print-gantt");
 const clean=()=>{document.body.classList.remove("print-gantt");root.remove();document.title=oldTitle;window.removeEventListener("afterprint",clean);if(ganttPrintCleanup===clean)ganttPrintCleanup=null;};
 ganttPrintCleanup=clean;window.addEventListener("afterprint",clean,{once:true});
 try{window.print();}catch(e){clean();toast(bi("Nie można otworzyć okna drukowania","Unable to open print dialog"));}
}

function downloadJson(data,file){const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function createSnapshot(){
 if(V.snapshot){toast("Wybrana migawka jest już zapisana.");return;}if(V.reviewFrom>V.reviewTo){toast("Data od nie może być po dacie do.");return;}
 V.modal={type:"snapshot"};modal("Zapisz migawkę przeglądu",'<p class="small muted">Zachowamy kopię całego bieżącego rejestru dla przyszłych porównań z wybranym okresem.</p><form id="snapshotForm" class="formgrid"><label class="full">Nazwa migawki *<input name="name" required value="Przegląd '+esc(fmtDate(V.reviewTo))+'" maxlength="100"></label></form>',btn("Anuluj","close","","outline")+'<button class="btn" type="submit" form="snapshotForm">Zapisz migawkę</button>');
}
document.addEventListener("click",e=>{
 const target=e.target.closest("[data-action],[data-route],[data-open]");if(!target)return;
 if(target.dataset.route){closeModal();go(target.dataset.route);return;}
 if(target.dataset.open){V.secret=null;showItem(target.dataset.open);return;}
 const a=target.dataset.action,id=target.dataset.id;
 switch(a){
 case "decisionOpen":showDecision(target.dataset.parent,id);break;
 case "decisionReveal":revealDecision(target.dataset.parent,id);break;
 case "decisionNew":decisionForm(target.dataset.parent);break;
 case "decisionEdit":decisionForm(target.dataset.parent,id);break;
 case "secretReveal":revealSecret(target.dataset.parent,target.dataset.scope,id,target.dataset.context);break;
 case "secretHide":hideSecret();break;
 case "secretPublishAsk":requestSecretPublish(id);break;
 case "secretPublishYes":publishSecret(id);break;
 case "secretPublishCancel":{const x=item(id);if(V.modal?.type==="publishSecret"&&V.modal.id===id&&x)showItem(id);break;}
 case "apNew":actionForm(target.dataset.parent,"",target.dataset.context);break;
 case "apOpen":actionForm(target.dataset.parent,id,target.dataset.context);break;
 case "apFinish":actionForm(target.dataset.parent,id,target.dataset.context,true);break;
 case "apStart":startAction(target.dataset.parent,id,target.dataset.context);break;
 case "apParent":{V.secret=null;const parent=planParent(id);if(parent)showPlanContext(parent);break;}
 case "apBack":{const m=V.modal;if(m?.context==="day")closeModal();else{const parent=planParent(m?.parentId);if(parent)showPlanContext(parent);else closeModal();}break;}
 case "setLang":switchLanguage(id);break;
 case "flows":flowManager();break;
 case "newFlow":case "renameFlow":case "addLane":case "renameLane":flowForm(a,id);break;
 case "chooseFlow":kanbanState().selected=id;persist();render();flowManager();break;
 case "laneUp":case "laneDown":{const f=currentFlow();if(!f)break;const i=f.columns.findIndex(c=>c.id===id),j=i+(a==="laneUp"?-1:1);if(i>=0&&j>=0&&j<f.columns.length){[f.columns[i],f.columns[j]]=[f.columns[j],f.columns[i]];persist();render();flowManager();}break;}
 case "removeLane":{const f=currentFlow();if(f&&id!=="inbox"&&S.items.every(x=>f.placements[x.id]!==id)){f.columns=f.columns.filter(c=>c.id!==id);persist();render();flowManager();}break;}
 case "moveCard":moveCardForm(id);break;
 case "moveTo":moveKanban(id,target.dataset.dest);break;
 case "people":directory();break;
 case "choose":if(person(id)){S.profile=id;persist();V.team="all";closeModal();go("day");}break;
 case "resetAsk":if(me().id==="1")modal("Przywrócić dane demo?","Zmiany i migawki z wersji 1.0.1–1.0.5 w tej przeglądarce zastąpi zestaw początkowy. Dane 1.0.0 pozostaną bez zmian.",btn("Anuluj","close","","outline")+btn("Przywróć dane","resetYes","","danger"));break;
 case "resetYes":if(me().id==="1"){const language=S.language;S=seedStrategy(buildDemo());S.language=language;persist();closeModal();if(storageOk)location.reload();else go("dashboard")}break;
 case "strat":V.strat=id;V.fold.clear();render();break;
 case "deptTree":case "deptPlan":V.department=id;V.strat=a==="deptTree"?"tree":"plan";V.fold.clear();go("strategy");break;
 case "direction":V.editDepartment=id;modal("Strategia · "+id,'<form id="directionForm" class="formgrid"><label class="full">Kierunek strategiczny<textarea name="direction" required maxlength="380">'+esc(S.directions[id])+'</textarea></label><button class="btn">Zapisz kierunek</button></form>');break;
 case "track":V.track=id;V.fold.clear();render();break;
 case "fold":if(V.fold.has(id))V.fold.delete(id);else V.fold.add(id);render();break;
 case "expand":V.fold.clear();render();break;
 case "collapse":V.fold=new Set(S.goals.filter(g=>g.type==="team").map(g=>g.id));render();break;
 case "shift":V.offset=id==="0"?0:V.offset+Number(id)*V.span/2;render();break;
 case "menu":{let open=$("nav").classList.toggle("open"),scrim=document.querySelector(".tabscrim");if(!scrim){scrim=document.createElement("div");scrim.className="tabscrim";document.body.append(scrim);scrim.addEventListener("click",()=>{$("nav").classList.remove("open");scrim.classList.remove("open");});}scrim.classList.toggle("open",open);break;}
 case "help":closeModal();go("help");break;
 case "new":showEdit(null,target.dataset.kind||"task");break;
 case "parkingNew":showEdit(null,"idea","park");break;
 case "activatePark":showEdit(id,null,"self");break;
 case "parkAsk":parkAsk(id);break;
 case "parkYes":parkSave(id);break;
 case "open":showItem(id);break;
 case "edit":showEdit(id);break;
 case "close":closeModal();break;
 case "transition":showTransition(id,target.dataset.op);break;
 case "kudos":{let x=item(id);if(x?.confidential&&!itemSecretOpen(x)){showMaskedItem(x);break;}if(x){x.kudos=(x.kudos||0)+1;log(x,"Dodano kudos w demonstratorze");persist();render();showItem(id);toast("Doceniono wkład");}break;}
 case "openMap":closeModal();V.mapId=id;go("map");break;
 case "mapfocus":V.mapId=id;render();break;
 case "mode":V.mode=target.dataset.mode;render();break;
 case "gantt-focus":V.ganttFocus=id;V.ganttDeps="all";V.ganttGroup="none";V.ganttSort="network";render();break;
 case "gantt-reset-deps":V.ganttFocus="all";V.ganttDeps="all";V.ganttSort="start";render();break;
 case "gantt-prev":V.ganttShift-=4;render();break;
 case "gantt-next":V.ganttShift+=4;render();break;
 case "gantt-now":V.ganttShift=0;render();break;
 case "newgoal":showGoalEdit(null);break;
 case "editgoal":showGoalEdit(id);break;
 case "estimateRules":showRules();break;
 case "snapshot":createSnapshot();break;
 case "reviewDrill":reviewDrill(target.dataset);break;
 case "ganttPdf":printGantt(target.dataset.track);break;
 case "print":clearGanttPrint();window.print();break;
 case "exportReview":downloadJson(reportData(),"management-review-"+iso()+".json");toast("Przygotowano JSON przeglądu");break;
 case "exportAll":downloadJson(publicExport(),"rkf-mgmt-os-"+iso()+".json");toast("Przygotowano kopię JSON");break;
 case "labeladd":{let inp=$("itemForm")?.elements.labels;if(inp){let a=inp.value.split(",").map(x=>x.trim()).filter(Boolean);if(!a.includes(target.dataset.label))a.push(target.dataset.label);inp.value=a.join(", ");}break;}
 }
});
document.addEventListener("change",e=>{const el=e.target,k=el.dataset.filter;if(el.form?.id==="itemForm"&&el.name==="destination")syncItemRoute(el.form);if(el.form?.id==="apForm"&&el.name==="status"){if(el.value==="done")el.form.elements.progress.value=100;else if(el.value==="new")el.form.elements.progress.value=0;else if(Number(el.form.elements.progress.value)===100)el.form.elements.progress.value=0;}if(el.name==="team"&&el.form?.id==="itemForm")el.form.elements.owner.innerHTML=opt(optionsFor(el.value),me().id);if(!k)return;if(k==="kanbanFlowLabel"){const f=currentFlow();if(f){f.label=el.value;persist();render();flowManager();}return;}if(k==="kanbanFlow"){kanbanState().selected=el.value;persist();render();return;}V[k]=el.value;if(k==="ganttSort"&&el.value!=="start")V.ganttGroup="none";if(k==="ganttFocus"&&el.value!=="all"){V.ganttDeps="all";V.ganttGroup="none";V.ganttSort="network";}if(k==="reviewFrom"||k==="reviewTo"){if(V.reviewFrom>V.reviewTo){toast("Data od nie może być po dacie do");if(k==="reviewFrom")V.reviewTo=V.reviewFrom;else V.reviewFrom=V.reviewTo;}}render();});
document.addEventListener("input",e=>{if(e.target.id==="staffSearch"){let any=false;for(const group of document.querySelectorAll(".orgGroup")){let found=false;for(const b of group.querySelectorAll(".staff")){b.hidden=!(group.querySelector("h3").textContent+" "+b.textContent).toLowerCase().includes(e.target.value.trim().toLowerCase());if(!b.hidden)found=any=true;}group.hidden=!found;}$("noMatch").hidden=any;}if(e.target.closest("#itemForm")&&["title","description"].includes(e.target.name))updateHints();});
document.addEventListener("submit",e=>{
 e.preventDefault();const f=e.target;
 if(f.id==="globalSearch"){V.query=String(new FormData(f).get("search")||"").trim();V.status="all";V.team="all";V.scope="all";V.mode="list";go("tasks",true);}
 if(f.id==="knowledgeSearch"){V.knowledgeQuery=String(new FormData(f).get("query")||"").trim();render();}
 if(f.id==="directionForm"){const d=f.elements.direction.value.trim();if(d){S.directions[V.editDepartment]=d;persist();closeModal();render();}}
 if(f.id==="flowForm")saveFlow(f);
 if(f.id==="decisionForm")saveDecision(f);
 if(f.id==="decisionResponse")saveDecisionResponse(f);
 if(f.id==="itemForm")saveItem(f,e.submitter?.value==="addAction");
 if(f.id==="apForm")saveAction(f);
 if(f.id==="goalForm")saveGoal(f,e.submitter?.value==="addAction");
 if(f.id==="transitionForm"){const d=Object.fromEntries(new FormData(f));if(!String(d.note||"").trim()){$("formError").textContent="Uzupełnij wymagane uzasadnienie lub rezultat.";return;}let x=item(V.modal.id);if(x)applyTransition(x,V.modal.op,d);}
 if(f.id==="rulesForm"){const data=new FormData(f);for(const k of Object.keys(C.categories))S.settings.estimateRules[k]=num(String(data.get(k)||""));persist();closeModal();render();toast("Zapisano reguły demonstracyjne");}
 if(f.id==="snapshotForm"){let name=String(new FormData(f).get("name")||"").trim();if(!name){toast("Wpisz nazwę migawki");return;}let snap={id:"S-"+Date.now(),name,at:now(),from:V.reviewFrom,to:V.reviewTo,items:JSON.parse(JSON.stringify(S.items)),goals:JSON.parse(JSON.stringify(S.goals))};S.snapshots.unshift(snap);V.snapshot=snap.id;persist();closeModal();render();toast("Migawka zapisana");}
});
$("overlay").addEventListener("click",e=>{if(e.target===$("overlay"))closeModal();});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&!$("overlay").hidden){if(V.secret)hideSecret();else closeModal();return;}
 if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-open][tabindex]")){e.preventDefault();showItem(e.target.dataset.open);}
 if(e.key==="Tab"&&!$("overlay").hidden){const focusable=[...$("modal").querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')];if(focusable.length){let first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&V.secret)hideSecret();});
 if(window.addEventListener)window.addEventListener("blur",()=>{if(V.secret)hideSecret();});
 persist();render();
 if(typeof MutationObserver!=="undefined"){const observer=new MutationObserver(records=>{if(S.language!=="en")return;for(const r of records){if(r.type==="characterData")translateNode(r.target);else for(const node of r.addedNodes){if(node.nodeType===1)translateTree(node);else if(node.nodeType===3)translateNode(node);}}});observer.observe(document.body,{subtree:true,childList:true,characterData:true});}

}
startRKF().catch(error=>{console.error(error);document.getElementById("content").textContent="Nie udało się otworzyć demonstratora. Odśwież stronę lub sprawdź połączenie z GitHub Pages.";});
