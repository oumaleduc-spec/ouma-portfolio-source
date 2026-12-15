function initGlobe(canvas,dots,buttons,activate) {
  if(!canvas?.getContext || typeof landRings==='undefined') return null;
  const g=canvas.getContext('2d');
  if(!g) return null;
  const rad=Math.PI/180, half=Math.PI/2, W=450,H=400;
  const xyz=(lon,lat)=>[Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)];
  const coords=dots.map(d=>[(parseFloat(d.style.left)*3.6-180)*rad,(85-parseFloat(d.style.top)*1.45)*rad]);
  const points=coords.map(c=>xyz(...c));
  const land=[];
  for(const ring of landRings){
    const Y=ring.map(p=>p[1]), low=Math.min(...Y),high=Math.max(...Y);
    for(let y=Math.ceil(low);y<high;y+=1){
      let cuts=[];
      for(let i=1;i<ring.length;i++){
        const [x0,y0]=ring[i-1],[x1,y1]=ring[i];
        if((y0>y)!==(y1>y))cuts.push(x0+(x1-x0)*(y-y0)/(y1-y0));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=1;i<cuts.length;i+=2){
        let step=1/Math.max(.15,Math.cos(y*rad));
        for(let x=Math.ceil(cuts[i-1]/step)*step;x<cuts[i];x+=step)land.push(xyz(x*rad,y*rad));
      }
    }
  }
  let lon=0,lat=0,scale=1,current=0,last=null,hits=[],frame=0;
  const clamp=(a,b,c)=>Math.min(c,Math.max(a,b));
  const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function paint() {
    const R=351*scale,sl=Math.sin(lon),cl=Math.cos(lon),sp=Math.sin(lat),cp=Math.cos(lat);
    function project([x,y,z]){
      const zz=x*sl+z*cl;
      return [W+R*(x*cl-z*sl),H-R*(y*cp-zz*sp),y*sp+zz*cp];
    }
    function line(seq){
      g.beginPath();let move=true;
      for(const pt of seq){
        const [x,y,z]=project(pt);
        if(z<=0){move=true;continue;}
        if(move)g.moveTo(x,y);else g.lineTo(x,y);move=false;
      }
      g.stroke();
    }
    g.clearRect(0,0,900,800);
    g.save();g.beginPath();g.arc(W,H,R,0,Math.PI*2);g.fillStyle='#11141b';g.fill();
    g.strokeStyle='#a7ff04';g.lineWidth=1.6;g.stroke();g.clip();
    g.strokeStyle='#32383e';g.lineWidth=1.25;
    for(let x=0;x<360;x+=15)line(Array.from({length:91},(_,i)=>xyz(x*rad,(2*i-90)*rad)));
    for(let y=-75;y<=75;y+=15)line(Array.from({length:181},(_,i)=>xyz(i*2*rad,y*rad)));
    g.fillStyle='#aa99d8';
    const size=Math.max(2.4,3.8*scale);
    for(const pt of land){const [x,y,z]=project(pt);if(z>0&&x>-size&&y>-size&&x<900&&y<800)g.fillRect(x-size/2,y-size/2,size,size)}
    const visible=dots.map((d,i)=>d.hidden?-1:i).filter(i=>i>=0);
    g.strokeStyle='#ff35a8';g.lineWidth=2.8;g.setLineDash([6,6]);
    for(const id of visible){
      if(id===current)continue;
      const a=points[id],b=points[current];
      const seq=Array.from({length:49},(_,i)=>{
        const v=a.map((n,j)=>n+(b[j]-n)*i/48),norm=Math.hypot(...v);
        return v.map(n=>n/norm);
      });
      line(seq);
    }
    g.setLineDash([]);hits=[];
    for(const id of [...visible.filter(i=>i!==current),current]){
      const [x,y,z]=project(points[id]);if(z<0)continue;
      const selected=id===current;hits.push([x,y,id]);
      g.fillStyle=selected?'#a7ff04':'#ff0090';g.strokeStyle='#0c0d09';g.lineWidth=3;
      g.beginPath();g.arc(x,y,selected?12:9,0,Math.PI*2);g.fill();g.stroke();
      if(selected){g.strokeStyle='#a7ff04';g.lineWidth=2;g.beginPath();g.arc(x,y,19,0,Math.PI*2);g.stroke()}
    }
    g.restore();
  }
  function focus(id,instant=false){
    cancelAnimationFrame(frame);current=id;
    const [x,y]=coords[id],a=lon,b=lat,c=scale,dx=Math.atan2(Math.sin(x-a),Math.cos(x-a));
    const zoom=['0','1'].includes(dots[id].dataset.layer)?2.4:1;
    const start=performance.now();
    function turn(t){
      if(!canvas.isConnected)return;
      const f=instant||motion?1:1-Math.pow(1-clamp(0,(t-start)/560,1),3);
      lon=a+dx*f;lat=b+(y-b)*f;scale=c+(zoom-c)*f;paint();
      if(f<1)frame=requestAnimationFrame(turn);
    }
    turn(start);
  }
  buttons.forEach(b=>b.onclick=()=>{
    cancelAnimationFrame(frame);
    const kind=b.dataset.rotate;
    if(kind==='reset')return focus(current);
    if(kind==='left'||kind==='right')lon+=(kind==='left'?-1:1)*.34/scale;
    else scale=clamp(.85,scale*(kind==='in'?1.32:1/1.32),6);
    paint();
  });
  const read=e=>{const r=canvas.getBoundingClientRect(),unit=Math.min(r.width/900,r.height/800);return [(e.clientX-r.left-r.width/2)/unit+W,(e.clientY-r.top-r.height/2)/unit+H]};
  canvas.onpointerdown=e=>{cancelAnimationFrame(frame);last=[...read(e),lon,lat];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(last){let [x,y]=read(e);lon=last[2]-(x-last[0])/(350*scale);lat=clamp(-half,last[3]+(y-last[1])/(350*scale),half);paint()}};
  canvas.onpointerup=e=>{
    if(!last)return;
    const [x,y]=read(e);
    if(Math.hypot(x-last[0],y-last[1])<10){
      const closest=hits.map(([a,b,id])=>[Math.hypot(x-a,y-b),id]).sort((a,b)=>a[0]-b[0])[0];
      if(closest&&closest[0]<26)activate(closest[1]);
    }
    last=null;
  };
  canvas.onpointercancel=()=>last=null;
  canvas.hidden=false;canvas.parentElement.querySelector('.map').hidden=true;
  canvas.parentElement.querySelector('.worldtools').hidden=false;
  return focus;
}
/* Each instance belongs to a single page, including in the offline edition. */
/* Tableau Public Embedding API v3. Nothing leaves the page until activation. */
function setupSkyward(panel,fr) {
  const button=panel.querySelector('[data-launch]'), status=panel.querySelector('[role=status]');
  const frame=panel.querySelector('#sky-frame'), full=panel.querySelector('.outline');
  const custom=panel.dataset.custom==='1';
  const initial=status.textContent, original=button.textContent;
  let timer,active=false,seq=0;
  function reset(msg=initial){
    ++seq; clearTimeout(timer);active=false;
    frame.replaceChildren();frame.hidden=true;
    button.setAttribute('aria-expanded','false');
    button.textContent=original;status.textContent=msg;
  }
  function failed(){
    reset(custom?(fr?'Tableau est indisponible.':'Tableau is unavailable.'):fr?'Tableau est indisponible ici. Utilisez le lien du plan d’action ou consultez l’accueil statique.':'Tableau is unavailable here. Use the action plan link or view the static cover.');
  }
  function show(backup){
    if(!panel.isConnected)return;
    const run=++seq, viz=document.createElement('tableau-viz');
    const url=backup?panel.dataset.backup:panel.dataset.home;
    const phone=window.matchMedia('(max-width: 760px)').matches;
    viz.setAttribute('toolbar','bottom');
    viz.setAttribute('hide-tabs','');
    viz.setAttribute('device',phone?'phone':'desktop');
    viz.setAttribute('width',phone?'100%':'1366');
    viz.setAttribute('height',phone?'760':'820');
    viz.setAttribute('aria-label',custom?'Tableau Public':'Skyward Airlines · Tableau Public');
    function next(){
      if(run!==seq)return;
      clearTimeout(timer);
      if(!custom && !backup && navigator.onLine!==false)show(true);else failed();
    }
    viz.addEventListener('vizloaderror',next,{once:true});
    viz.addEventListener('firstinteractive',()=>{
      if(run!==seq)return;
      clearTimeout(timer);
      status.textContent=custom?'Tableau Public':backup?(fr?'Plan d’action · Groupe 3':'Action plan · Team 3'):(fr?'Accueil · Groupe 3':'Home · Team 3');
    },{once:true});
    status.textContent=custom?'Tableau Public':backup?(fr?'Ouverture du plan d’action…':'Loading action plan…'):(fr?'Chargement de Tableau Public…':'Loading Tableau Public…');
    full.href=url+'?:showVizHome=no&:embed=yes&:toolbar=yes';
    timer=setTimeout(next,18000);
    viz.setAttribute('src',url);
    frame.hidden=false;frame.replaceChildren(viz);
  }
  button.hidden=false;
  button.onclick=()=>{
    if(active){reset();return;}
    if(navigator.onLine===false){
      reset(fr?'Hors connexion · Le visuel et les résultats restent disponibles.':'Offline · The cover and findings remain available.');
      return;
    }
    active=true;button.textContent=fr?'Fermer le tableau ↑':'Close dashboard ↑';
    button.setAttribute('aria-expanded','true');
    status.textContent=fr?'Connexion à Tableau Public…':'Connecting to Tableau Public…';
    if(customElements.get('tableau-viz')){show(false);return;}
    const run=++seq, module=document.createElement('script');
    module.type='module';
    module.src='https://public.tableau.com/javascripts/api/tableau.embedding.3.latest.min.js';
    module.onload=()=>{if(run===seq){clearTimeout(timer);show(false);}};
    module.onerror=()=>{if(run===seq)failed();};
    timer=setTimeout(failed,15000);
    document.head.append(module);
  };
}

// Synthetic teaching sample. No source records, host IDs or report requests.
function sampleNY(){
 const hosts=[4,3,2,1,1,1,3,2,1,1,1]; // 20 per borough
 const scores=[72,74,93,86,78,79,81,92,76,null,88,94,83,98,null,71,91,99,82,96];
 const reviews=[12,3,16,5,8,7,10,3,9,0,18,6,9,23,0,2,30,18,6,7];
 return ['Manhattan','Brooklyn','Queens'].flatMap((area,a)=>{
  let i=0;
  return hosts.flatMap((size,h)=>Array.from({length:size},()=>{
   const n=i++,j=(n+a*3)%20,price=60+((n*47+a*23)%235);
   const score=scores[j],count=reviews[j];
   const quality=score==null||!count?4:score<80?0:score<85?1:score<90||count<10?2:3;
   return {id:'A'+(101+a*20+n),host:'H'+(11+a*11+h),area,size,price,band:price<100?'low':price<200?'mid':'high',score,count,quality};
  }));
 }).map((row,_,all)=>{
   const repeat=all.filter(x=>x.host===row.host&&x.quality===0).length>1;
   return {...row,repeat,priority:repeat&&row.quality===0&&row.count>=5};
 });
}
function inspectNY(all,{area='all',group='all',band='all',first=false}){
 const rows=all.filter(r=>(area==='all'||r.area===area)&&(band==='all'||r.band===band)&&(!first||r.priority)&&
  (group==='all'||(group==='repeat'?r.repeat:group==='many'?r.size>1:r.size===1)))
 .sort((a,b)=>Number(b.priority)-Number(a.priority)||a.quality-b.quality||b.count-a.count||a.id.localeCompare(b.id));
 const segments=[0,1,2,3,4].map(q=>rows.filter(r=>r.quality===q).length);
 const priority=rows.filter(r=>r.priority).length;
 return {rows,segments,priority,hosts:new Set(rows.map(r=>r.host)).size,coverage:rows.length?(1-segments[4]/rows.length):null};
}
function wireNY(el,fr){
 const all=sampleNY(),q=s=>el.querySelector(s),many=s=>Array.from(el.querySelectorAll(s)),fields=many('select');
 const names=fr?['Note faible','À risque','Proche du seuil','Bon niveau','Sans note']:['Low score','At risk','Near good','Good','Unrated'];
 const labels=fr?['Annonces','Hôtes','Avec note','Priorités']:['Listings','Hosts','Rated','Priorities'];
 let first=false,share=false,page=0;
 const pct=v=>v==null?'—':(100*v).toLocaleString(fr?'fr-FR':'en-US',{maximumFractionDigits:1})+'%';
 function render(){
  const state=Object.fromEntries(fields.map(f=>[f.dataset.field,f.value]));
  const {rows,segments,hosts,priority,coverage}=inspectNY(all,{...state,first}),n=rows.length;
  q('.lab-kpis').innerHTML=[n,hosts,pct(coverage),priority].map((v,i)=>'<div><b>'+v+'</b><span>'+labels[i]+'</span></div>').join('');
  q('.lab-bars').innerHTML=segments.map((v,i)=>'<div><span>'+names[i]+'</span><div><i style="width:'+(n?100*v/n:0)+'%"></i></div><b>'+(share?pct(n?v/n:null):v)+'</b></div>').join('');
  q('[data-first]').setAttribute('aria-pressed',String(first));
  many('[data-unit]').forEach(b=>b.setAttribute('aria-pressed',String(share===(b.dataset.unit==='share'))));
  const pageCount=Math.ceil(n/3);
  q('[data-page]').textContent=pageCount?(page+1)+' / '+pageCount:'';
  q('[data-prev]').disabled=!page;q('[data-next]').disabled=page+1>=pageCount;
  q('.lab-nav').hidden=pageCount<2;
  const empty=fr?'Aucun résultat. Essaie une autre combinaison.':'No results. Try a different combination.';
  q('.lab-cases').innerHTML=rows.slice(page*3,page*3+3).map(r=>'<div><div><b>'+r.id+' · '+r.host+'</b><span>'+r.area+' · $'+r.price+'</span></div><div><b>'+(r.score==null?'—':r.score+'/100')+'</b><span>'+r.count+(fr?' avis':' reviews')+'</span></div><strong>'+(r.priority?(fr?'Priorité':'Priority'):names[r.quality])+'</strong></div>').join('')||empty;
  const advice=fr?['Élargir la sélection pour comparer les profils.','Examiner les avis des annonces prioritaires avec l’hôte avant toute décision.','Lire les commentaires et vérifier si les avis sont assez nombreux.','Demander un retour neutre aux voyageurs. Une note absente ne signale pas une mauvaise expérience.','Comparer les commentaires récurrents et proposer une amélioration ciblée.','Suivre la qualité et vérifier les nouveaux avis.']:
  ['Broaden the filters to compare host profiles.','Review the priority cases with the host before taking action.','Check the comments and the volume of evidence first.','Invite neutral feedback. Missing ratings do not imply poor experiences.','Compare recurring comments and suggest one service change.','Monitor quality as new reviews arrive.'];
  q('.lab-note').textContent=(fr?'Action proposée · ':'Suggested action · ')+advice[!n?0:priority?1:segments[0]?2:segments[4]?3:segments[1]||segments[2]?4:5];
 }
 fields.forEach(s=>s.onchange=()=>{page=0;render()});
 q('[data-first]').onclick=()=>{page=0;first=!first;render()};
 many('[data-unit]').forEach(b=>b.onclick=()=>{share=b.dataset.unit==='share';render()});
 q('[data-prev]').onclick=()=>{page--;render()};q('[data-next]').onclick=()=>{page++;render()};
 q('[data-reset]').onclick=()=>{fields.forEach(s=>s.value='all');page=0;first=share=false;render()};
 render();el.hidden=false;
}

function startPortfolio() {
  'use strict';
  const one = selector => document.querySelector(selector);
  const many = selector => Array.from(document.querySelectorAll(selector));
  const fr = document.documentElement.lang === 'fr';
  const mark = (elements, choice) => elements.forEach(el => el.setAttribute('aria-pressed',String(el === choice)));
  const menu = one('#menu'), nav = one('#nav');
  function toggle(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('visible',open);
  }
  menu.onclick = () => {
    const open = !nav.classList.contains('visible');
    toggle(open);
    if(open) nav.querySelector('a').focus();
  };
  nav.onclick = () => toggle(false);
  document.onkeydown = e => {
    if(e.key === 'Escape' && nav.classList.contains('visible')) {toggle(false); menu.focus();}
  };
  document.onclick = e => {
    if(!nav.contains(e.target) && !menu.contains(e.target)) toggle(false);
  };
  function fold(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  }
  if(one('#projects')) {
    const cards=many('.card'), filters=many('[data-filter]'), search=one('input[type=search]'), all=one('#all'), status=one('#count');
    let category = 'All';
    function filter(key) {
      category = key;
      mark(filters, filters.find(el => el.dataset.filter === key));
      const words = fold(search.value).split(/\s+/);
      let n=0;
      for (const card of cards) {
        const match = key==='Featured' ? Number(card.dataset.index)<3 : key==='All'||card.dataset.category===key;
        const text = fold(card.textContent+' '+card.dataset.query);
        card.hidden = !match || !words.every(word => text.includes(word));
        if(!card.hidden) n++;
      }
      status.classList.toggle('sr',n>0);
      status.textContent=n ? n+(fr?' projet':' project')+(n>1?'s':'') : (fr?'Aucun résultat. Essayez un autre terme ou affichez tous les projets.':'No matches. Try a different term or view all projects.');
      all.hidden = key==='All' && !search.value;
    }
    filters.forEach(el => el.onclick = () => {search.value='';filter(el.dataset.filter);});
    search.oninput=()=>filter(category==='Featured' ? 'All' : category);
    all.onclick=()=>{search.value=''; filter('All'); filters[1].focus({preventScroll:true}); one('#projects').scrollIntoView();};
    filter('All');
    const layers=many('[data-type]'), loc=many('.locations button'), dots=many('.point'), map=one('.map');
    const albums=many('[data-destination]');
    let globe=null;
    function openAlbum(row){
      row.querySelectorAll('img[data-photo]').forEach(img=>{
        img.src=assets[img.dataset.photo];img.removeAttribute('data-photo');
      });
    }
    function select(el) {
      albums.forEach(row=>{
        row.hidden=row.dataset.destination!==el.dataset.place;
        if(!row.hidden)openAlbum(row);
      });
      if(globe)globe(Number(el.dataset.place));
      mark(loc,el);
      const list=el.parentElement;
      if(list&&list.scrollHeight>list.clientHeight){
        const {top,bottom}=el.getBoundingClientRect(),box=list.getBoundingClientRect();
        if(top<box.top||bottom>box.bottom)list.scrollTop+=top-box.top-10;
      }
      const target=dots.find(d=>d.dataset.place===el.dataset.place);
      dots.forEach(d=>d.classList.toggle('chosen',d===target));
      const zoom=['0','1'].includes(el.dataset.layer)?3.8:1;
      const offset=pct=>Math.min(0,Math.max(100-100*zoom,50-parseFloat(pct)*zoom));
      map.style.setProperty('--pin',String(1/zoom));
      map.style.transform='translate('+offset(target.style.left)+'%,'+offset(target.style.top)+'%) scale('+zoom+')';
      const count=el.querySelector('.album-size')?.textContent;
      one('#place').textContent=el.querySelector('b').textContent+' · '+el.querySelector('small').textContent+(count?' · '+count.slice(0,2)+' photo'+(count.startsWith('01 ')?'':'s'):'');
    }
    function choose(btn) {
      mark(layers,btn);
      [...loc,...dots].forEach(el=>el.hidden=el.dataset.layer!==btn.dataset.type);
      select(loc.find(el=>!el.hidden));
    }
    layers.forEach(el=>el.onclick=()=>choose(el));
    loc.forEach(el=>el.onclick=()=>select(el));
    dots.forEach(el=>el.onclick=()=>select(loc.find(b=>b.dataset.place===el.dataset.place)));
    albums.forEach((row,index)=>row.querySelectorAll('[data-turn]').forEach(btn=>{
      btn.hidden=albums.length<2;
      btn.onclick=()=>{
        const next=albums[(index+Number(btn.dataset.turn)+albums.length)%albums.length];
        const city=loc[Number(next.dataset.destination)];
        const type=layers[Number(city.dataset.layer)];
        mark(layers,type);
        [...loc,...dots].forEach(el=>el.hidden=el.dataset.layer!==type.dataset.type);
        select(city);
        next.querySelector('[data-turn="'+btn.dataset.turn+'"]').focus({preventScroll:true});
        next.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      };
    }));
    layers.forEach(btn=>{btn.hidden=!loc.some(el=>el.dataset.layer===btn.dataset.type)});
    if(loc.length){
    choose(layers.find(btn=>!btn.hidden));
    try {
      globe=initGlobe(one('#earth'),dots,many('[data-rotate]'),idx=>select(loc[idx]));
      if(globe)globe(loc.findIndex(el=>!el.hidden),true);
    } catch { if(one('#earth')) one('#earth').hidden=true; map.hidden=false; if(one('.worldtools'))one('.worldtools').hidden=true; }
  }
  }
  const reveal=one('.reveal');
  if(reveal)reveal.onclick=()=>{
    const active=reveal.getAttribute('aria-pressed')!=='true';
    reveal.setAttribute('aria-pressed',String(active));one('.shoot').classList.toggle('original',active);
    reveal.setAttribute('aria-label',active?(fr?'Revenir au portrait graphique':'Return to print portrait'):(fr?'Voir le portrait original':'Show original portrait'));
  };
  const dialog=one('#viewer');
  if(dialog && typeof dialog.showModal==='function'){
    many('figure img').forEach(image=>{
      const b=document.createElement('button');b.dataset.zoom='evidence';
      image.before(b);b.append(image);
    });
    let group=[],index=0;
    function change(amount){
      index=(index+amount+group.length)%group.length;
      const image=group[index].querySelector('img'),large=dialog.querySelector('img');
      large.src=image.src;large.alt=image.alt;
      dialog.querySelector('small').textContent=(index+1)+' / '+group.length+' · '+image.alt;
      for(const b of dialog.querySelectorAll('[data-forward],[data-back]'))b.hidden=group.length<2;
    }
    const items=many('[data-zoom]');
    items.forEach(el=>el.onclick=()=>{
      group=items.filter(x=>x.dataset.zoom===el.dataset.zoom);index=group.indexOf(el);
      change(0);dialog.showModal();
    });
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.querySelector('[data-back]').onclick=()=>change(-1);
    dialog.querySelector('[data-forward]').onclick=()=>change(1);
    dialog.onkeydown=e=>{if(e.key==='ArrowRight')change(1);if(e.key==='ArrowLeft')change(-1);};
    let touch;
    dialog.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null};
    dialog.ontouchend=e=>{
      if(!touch||group.length<2||e.touches.length)return;
      const last=e.changedTouches[0],dx=last.clientX-touch.clientX;
      if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(last.clientY-touch.clientY))change(dx<0?1:-1);
      touch=null;
    };
    dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  }
  many('[data-lab]').forEach(el=>wireNY(el,fr));
  const sky=one('[data-sky]');
  if(sky)setupSkyward(sky,fr);
  const choices=many('[data-demo]');
  choices.forEach(el=>el.onclick=()=>{
    mark(choices,el);
    many('[data-view]').forEach(v=>v.hidden=v.dataset.view!==el.dataset.demo);
  });
}
startPortfolio();
