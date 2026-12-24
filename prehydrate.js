/* Pilier v1.0 : la page d'accueil a été pré-rendue un autre jour (lundi 2 nov.). Avant l'hydratation React, on remet la date, la salutation et la semaine d'aujourd'hui (heure de Toronto), sinon React signale une erreur #418. Même logique que l'app, avec les valeurs par défaut (séances lun · mer · ven, rien d'enregistré). */
(function(){try{
var tz="America/Toronto",now=new Date();
var ymd=new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
var parts=ymd.split("-").map(Number);
var day=new Date(parts[0],parts[1]-1,parts[2]);
var hour=Number(new Intl.DateTimeFormat("en-CA",{hour:"numeric",hour12:false,timeZone:tz}).format(now));
var greet=hour<12?"Bonjour":hour<18?"Bon après-midi":"Bonsoir";
var wd=day.getDay();
var names=["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
var planned=[1,3,5].indexOf(wd)>=0;
var hdr=document.querySelector("header p.uppercase");
if(hdr){var t0=[...hdr.childNodes].find(function(n){return n.nodeType===3;});if(t0)t0.nodeValue=names[wd];else hdr.textContent=names[wd];}
var h1=document.querySelector("header h1");
if(h1){var tn=[...h1.childNodes].filter(function(n){return n.nodeType===3;});
if(tn.length>=2){tn[0].nodeValue=greet;tn[tn.length-1].nodeValue=".";for(var k=1;k<tn.length-1;k++)tn[k].nodeValue="";}
else if(tn.length===1){tn[0].nodeValue=greet+".";}
else h1.textContent=greet+".";}
var lis=document.querySelectorAll("ol.grid-cols-2 > li");
if(lis[1]){var ps=lis[1].querySelectorAll("p");var st=ps[ps.length-1];if(st)st.textContent=planned?"Aujourd\u2019hui":"Pas aujourd\u2019hui";}
var monday=new Date(day);monday.setDate(day.getDate()-((wd+6)%7));
var cells=document.querySelectorAll("ol.grid-cols-7 > li");
cells.forEach(function(li,i){var d=new Date(monday);d.setDate(monday.getDate()+i);
li.className="flex flex-col items-center gap-2 rounded-2xl py-3 "+(d.getTime()===day.getTime()?"bg-panel shadow-card":"bg-transparent");
var n=li.querySelectorAll("span")[1];if(n)n.textContent=String(d.getDate());});
var hs=document.querySelectorAll("h2");
hs.forEach(function(h){if(h.textContent.trim()==="Aussi, si tu veux"){var q=h.nextElementSibling;if(q)q.textContent=planned?"Après les haltères. Pas à la place du matin.":"Jour libre. Rien d\u2019obligatoire ici.";}});
}catch(e){}})();
