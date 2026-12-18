/* Management OS · rev 1.0.0 · all demo content is fictional. */
window.MOS_CONFIG={
 version:"1.0.0",key:"management-os-demo.v1.0.0",
 teams:["PMSO (demo)","Operacje (demo)","IT (demo)","Finanse (demo)","Logistyka (demo)"],
 roles:["Koordynator","Ekspert","Właściciel procesu","Menedżer","Decydent"],
 priorities:["Niski","Normalny","Wysoki","Krytyczny"],
 categories:{"Analiza":8,"Koncepcja":12,"Dokumentacja":5,"Weryfikacja":4,"Wdrożenie":16,"Decyzja":2,"Wsparcie":6,"Inne":null},
 statuses:{new:["Nowe","gray"],accepted:["Przyjęte","blue"],in_progress:["W realizacji","blue"],blocked:["Zablokowane","red"],review:["Do potwierdzenia","amber"],done:["Zakończone","green"],rejected:["Odrzucone","gray"]},
 kinds:{task:"Zadanie",request:"Request",decision:"Decyzja",idea:"Pomysł"},
 goals:{company:"Cel firmy",team:"Cel działu",initiative:"Inicjatywa"}
};
window.MOS_UTIL={
 iso:(offset=0)=>{let d=new Date();d.setDate(d.getDate()+offset);let y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,"0"),n=String(d.getDate()).padStart(2,"0");return y+"-"+m+"-"+n;},
 stamp:(offset=0)=>{let d=new Date();d.setDate(d.getDate()+offset);d.setHours(9,0,0,0);return d.toISOString()}
};
window.MOS_SEED=()=>{
 const {iso,stamp}=MOS_UTIL;const base={description:"",result:"",team:"PMSO (demo)",source:"PMSO (demo)",role:"Ekspert",priority:"Normalny",category:"Analiza",labels:[],start:iso(-3),due:iso(5),progress:0,weight:0,goalId:"",depends:[],confirmClose:false,blockedAt:null,dailyCost:null,actualCost:null,impact:"",impactType:"",investment:null,benefit:null,ownerNote:"",createdAt:stamp(-12),acceptedAt:null,completedAt:null,kudos:0,events:[]};
 const mk=(o)=>{let x={...base,...o};x.events=[{at:x.createdAt,text:"Utworzono przykładowy temat"}];if(x.acceptedAt)x.events.push({at:x.acceptedAt,text:"Przyjęto odpowiedzialność"});if(x.blockedAt)x.events.push({at:x.blockedAt,text:"Zarejestrowano blokadę"});if(x.completedAt)x.events.push({at:x.completedAt,text:"Zakończono z potwierdzonym rezultatem"});return x;};
 return {schema:1,revision:"1.0.0",labels:["Standaryzacja","Dane","Ryzyko","Decyzja KS","Wdrożenie","Doskonalenie","Współpraca"],
 goals:[
  {id:"G-01",type:"company",title:"Poprawa terminowości realizacji projektów",desc:"Fikcyjny cel pokazujący połączenie z inicjatywami zespołów.",team:"Cała organizacja",parent:"",weight:100,kpi:"Realizacja zleceń w terminie",current:78,target:90,unit:"%",events:[{at:stamp(-20),text:"Utworzono przykładowy cel"}]},
  {id:"G-02",type:"team",title:"Standaryzacja zarządzania projektami",desc:"Zwiększenie przewidywalności i widoczności ryzyka.",team:"PMSO (demo)",parent:"G-01",weight:100,kpi:"Udział zespołów stosujących standard",current:30,target:100,unit:"%",events:[{at:stamp(-19),text:"Utworzono przykładowy cel"}]},
  {id:"G-03",type:"initiative",title:"Rutyny zarządcze i standard decyzji",desc:"Opracowanie katalogu, narzędzia i pilotaż.",team:"PMSO (demo)",parent:"G-02",weight:60,kpi:"Zespoły objęte pilotażem",current:0,target:3,unit:"zespoły",events:[{at:stamp(-18),text:"Utworzono inicjatywę"}]},
  {id:"G-04",type:"initiative",title:"Wczesna identyfikacja zagrożeń",desc:"Dane wejściowe i mechanizm eskalacji.",team:"PMSO (demo)",parent:"G-02",weight:40,kpi:"Wcześniejsza identyfikacja ryzyk",current:30,target:70,unit:"%",events:[{at:stamp(-18),text:"Utworzono inicjatywę"}]}
 ],
 items:[
  mk({id:"T-101",kind:"task",title:"Opracować katalog rutyn",description:"Zdefiniować cele i oczekiwane rezultaty rutyn w pilotażu.",result:"Katalog i zakres standardu przygotowane.",status:"done",progress:100,weight:20,goalId:"G-03",category:"Koncepcja",labels:["Standaryzacja"],start:iso(-17),due:iso(-10),createdAt:stamp(-18),acceptedAt:stamp(-17),completedAt:stamp(-10),kudos:3}),
  mk({id:"T-102",kind:"task",title:"Przygotować demonstrator standardu",description:"Przygotowanie modułu wspierającego organizację spotkań.",status:"in_progress",progress:50,weight:30,goalId:"G-03",category:"Wdrożenie",labels:["Standaryzacja","Wdrożenie"],start:iso(-7),due:iso(2),acceptedAt:stamp(-8),depends:["T-101"],role:"Koordynator",priority:"Wysoki"}),
  mk({id:"T-103",kind:"task",title:"Uruchomić pilotaż standardu",description:"Uruchomienie pilotażu po uzgodnieniu zasobów.",status:"blocked",progress:0,weight:50,goalId:"G-03",category:"Wdrożenie",labels:["Wdrożenie","Ryzyko"],start:iso(-2),due:iso(8),acceptedAt:stamp(-3),blockedAt:stamp(-2),depends:["T-102","D-104"],role:"Właściciel procesu",priority:"Wysoki",impact:"Zespół",impactType:"Termin",ownerNote:"Oczekujemy na decyzję o zasobach."}),
  mk({id:"D-104",kind:"decision",title:"Zatwierdzić zasoby do pilotażu",description:"Wskazać zasoby do wdrożenia. Opcje: realizacja własna lub wsparcie IT.",status:"blocked",progress:0,team:"Operacje (demo)",role:"Decydent",priority:"Krytyczny",category:"Decyzja",labels:["Decyzja KS","Ryzyko"],start:iso(-12),due:iso(-2),createdAt:stamp(-14),acceptedAt:stamp(-13),blockedAt:stamp(-12),dailyCost:5000,impact:"Firma",impactType:"Finanse i termin",ownerNote:"Oczekiwana decyzja: zatwierdzenie zasobów. Przykład kosztu jest fikcyjny.",investment:40000,benefit:100000}),
  mk({id:"R-105",kind:"request",title:"Dostarczyć zestaw danych do analizy",description:"Uzgodnić minimalny zestaw danych oraz zakres odpowiedzialności.",status:"new",team:"Finanse (demo)",role:"Ekspert",category:"Analiza",priority:"Wysoki",labels:["Dane","Współpraca"],start:iso(0),due:iso(3),createdAt:stamp(-1),confirmClose:true}),
  mk({id:"T-106",kind:"task",title:"Uzgodnić wskaźnik ryzyka",description:"Uzgodnienie zakresu i definicji miernika.",status:"done",progress:100,weight:60,goalId:"G-04",category:"Dokumentacja",labels:["Dane","Ryzyko"],start:iso(-14),due:iso(-8),createdAt:stamp(-15),acceptedAt:stamp(-14),completedAt:stamp(-8),result:"Definicja wskaźnika i przykładowe dane zapisane.",kudos:2}),
  mk({id:"T-107",kind:"task",title:"Weryfikacja reguł wczesnego ostrzegania",description:"Sprawdzić przykłady alertów i ich przydatność.",status:"review",progress:100,weight:40,goalId:"G-04",category:"Weryfikacja",labels:["Ryzyko","Dane"],start:iso(-6),due:iso(0),acceptedAt:stamp(-7),confirmClose:true,depends:["T-106"],result:"Zestaw demonstracyjnych scenariuszy przekazany do oceny.",role:"Menedżer"}),
  mk({id:"R-108",kind:"request",title:"Przekazać instrukcję zespołom",description:"Przekazać informacje o standardzie po ukończeniu pilotażu.",status:"accepted",team:"IT (demo)",source:"PMSO (demo)",category:"Wsparcie",labels:["Wdrożenie","Współpraca"],start:iso(4),due:iso(10),createdAt:stamp(-4),acceptedAt:stamp(-3),depends:["T-103"],role:"Koordynator"}),
  mk({id:"T-109",kind:"task",title:"Przygotować materiał okresowy",description:"Pobrać stan inicjatyw i omówić kolejne kroki.",status:"in_progress",progress:45,category:"Dokumentacja",labels:["Dane"],start:iso(-2),due:iso(0),acceptedAt:stamp(-3),role:"Koordynator"}),
  mk({id:"R-110",kind:"request",title:"Weryfikacja powtarzalnego problemu danych",description:"Brak spójnych danych w przykładowym procesie. Sprawdzić istniejące rozwiązania.",status:"done",team:"IT (demo)",source:"Operacje (demo)",progress:100,category:"Weryfikacja",labels:["Dane","Doskonalenie"],start:iso(-25),due:iso(-18),createdAt:stamp(-26),acceptedAt:stamp(-25),completedAt:stamp(-20),result:"Ustalono kontrolę kompletności i wspólne definicje danych.",kudos:2}),
  mk({id:"I-111",kind:"idea",title:"Uprościć rejestrowanie rutyn",description:"Jedna karta zadań zamiast ponownego raportowania tych samych czynności.",status:"new",category:"Koncepcja",labels:["Doskonalenie"],createdAt:stamp(-3),start:iso(1),due:iso(15),team:"PMSO (demo)",role:"Ekspert"}),
  mk({id:"D-112",kind:"decision",title:"Uzgodnić okres przeglądów",description:"Ustalenie trybu i formatu okresowych przeglądów.",status:"done",progress:100,category:"Decyzja",labels:["Decyzja KS"],start:iso(-15),due:iso(-12),createdAt:stamp(-16),acceptedAt:stamp(-15),completedAt:stamp(-13),result:"Przegląd miesięczny z migawką stanu.",role:"Decydent",team:"PMSO (demo)"})
 ],
 snapshots:[],notes:"",settings:{estimateRules:{...MOS_CONFIG.categories}}
 };
};
