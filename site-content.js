/* Shared, public-only site content. Update site-content.json once for homepage, schedule, and highlights. */
(()=>{'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localDate=d=>new Date(d+'T12:00:00');
const day=d=>localDate(d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
const monthDate=(y,m)=>new Date(y,m,1);
const monthLabel=(y,m)=>monthDate(y,m).toLocaleDateString('en-US',{month:'long',year:'numeric'});
let DATA;
function eventDetails(e){return `<strong>${esc(e.title)}</strong><p>${esc(day(e.date))}${e.time?' · '+esc(e.time):''}</p><p>${esc(e.location)}</p>${e.description?`<p>${esc(e.description)}</p>`:''}${e.status?`<p><span class="event-status ${e.status==='Completed'?'done':''}">${esc(e.status)}</span></p>`:''}`;}
function eventCard(e){return `<a class="shared-event-card" href="schedule.html?event=${encodeURIComponent(e.id)}"><span class="shared-event-date">${esc(day(e.date))}</span><span class="shared-event-copy"><strong>${esc(e.title)}</strong><small>${esc(e.category)}${e.time?' · '+esc(e.time):''}</small><small>${esc(e.location)}</small></span><span aria-hidden="true">›</span></a>`;}
function viewLabel(id){
 const video=id.startsWith('video:');
 return `<span class="site-views" data-view="${esc(id)}" title="Once per browser per day since Dec 28, 2026" hidden><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${video?'<path d="M7 4L20 12L7 20Z"/>':'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>'}</svg><span></span></span>`;
}
function setupViews(viewer){
 const labels=[...document.querySelectorAll('[data-view]')];
 const ids=[...new Set(labels.map(el=>el.dataset.view))];
 const counted=new Set(), totals=new Map();
 async function request(items,record=false){
   const res=await fetch('https://ceqelqrhugykwuydldwe.supabase.co/rest/v1/rpc/hereford_site_views',{
     method:'POST',headers:{apikey:"sb_publishable_MMsZ7JCChiarkfO6G2Tj7w_sGl3QIUz",'Content-Type':'application/json'},
     body:JSON.stringify({items,viewer:record?viewer:null}),keepalive:record,signal:AbortSignal.timeout(45000)
   });
   if(!res.ok)throw Error('Views unavailable');
   for(const {item_id:id,total} of await res.json()){
     if(total<(totals.get(id)||0))continue;
     totals.set(id,total);
     const unit=id.startsWith('video:')?'play':'view';
     for(const el of labels)if(el.dataset.view===id){
       el.querySelector('span').textContent=total.toLocaleString()+' '+unit+(total===1?'':'s');
       el.hidden=false;
     }
   }
 }
 function refresh(){
   for(let i=0;i<ids.length;i+=50)request(ids.slice(i,i+50)).catch(()=>{});
 }
 function count(id){
   if(counted.has(id))return;
   counted.add(id);
   request([id],true).catch(()=>counted.delete(id));
 }
 refresh();
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 for(const video of document.querySelectorAll('.shared-feature video')){
   video.addEventListener('playing',()=>{
     count('video:'+video.getAttribute('src'));
     count('post:'+video.closest('article').id);
   });
 }
 if(!('IntersectionObserver' in window))return;
 // Observe the opening paragraph, not the entire photo gallery or homepage card.
 const visible=new Set(), timers=new Map();
 function update(el){
   clearTimeout(timers.get(el));
   if(!document.hidden&&visible.has(el)){
     timers.set(el,setTimeout(()=>count('post:'+el.closest('article').id),2000));
   }
 }
 const observer=new IntersectionObserver(entries=>{
   for(const e of entries){
     if(e.intersectionRatio>=0.5)visible.add(e.target);else visible.delete(e.target);
     update(e.target);
   }
 },{threshold:0.5});
 document.querySelectorAll('article.shared-feature > p:first-of-type').forEach(el=>observer.observe(el));
 document.addEventListener('visibilitychange',()=>visible.forEach(update));
}
function shareButton(p){
 return `<button type="button" class="post-share" ${p.id?'data-id="'+esc(p.id)+'"':''} data-title="${esc(p.title)}" aria-label="Share ${esc(p.title)}">
 <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>
 Share${p.id?'<b title="Shares and link copies"></b>':''}</button><small class="share-feedback" role="status"></small>`;
}
function setupShareCounts(){
 const buttons=[...document.querySelectorAll('.post-share[data-id]')];
 const ids=[...new Set(buttons.map(b=>b.dataset.id))];
 async function update(posts,record_share=false){
   try {
     const r=await fetch('https://ceqelqrhugykwuydldwe.supabase.co/rest/v1/rpc/hereford_site_shares',{
       method:'POST',headers:{apikey:"sb_publishable_MMsZ7JCChiarkfO6G2Tj7w_sGl3QIUz",'Content-Type':'application/json'},
       body:JSON.stringify({posts,record_share}),keepalive:record_share,signal:AbortSignal.timeout(30000)
     });
     if(!r.ok)return;
     for(const {post_id,total} of await r.json()){
       for(const b of buttons){
         if(b.dataset.id!==post_id)continue;
         const count=b.querySelector('b');
         if(Number(count.dataset.total||0)>total)continue;
         count.dataset.total=String(total);
         count.textContent=total.toLocaleString();
         b.setAttribute('aria-label','Share '+b.dataset.title+', '+total+' '+(total===1?'share':'shares'));
       }
     }
   } catch { /* Sharing still works if totals are unavailable. */ }
 }
 function refresh(){for(let i=0;i<ids.length;i+=50)update(ids.slice(i,i+50));}
 if(ids.length){
   refresh();
   window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 }
 return button=>{if(button.dataset.id)update([button.dataset.id],true);};
}
function setupSectionShares(){
 for(const slot of document.querySelectorAll('[data-share-path]')){
   slot.innerHTML=shareButton({title:slot.dataset.shareTitle});
   slot.querySelector('button').dataset.path=slot.dataset.sharePath;
 }
 setupSharing();
 const target=document.getElementById(location.hash.slice(1));
 if(target?.matches('.tournament-map,.league-panel'))target.scrollIntoView();
}
function setupSharing(){
 const record=setupShareCounts();
 for(const button of document.querySelectorAll('.post-share')){
   const feedback=button.nextElementSibling;
   const url='https://herefordrecwrestling.com/'+(button.dataset.path||'highlights.html#'+encodeURIComponent(button.dataset.id));
   const payload={title:button.dataset.title+' | Hereford Rec Wrestling',url};
   let reset;
   button.onclick=async()=>{
     clearTimeout(reset);
     feedback.textContent='';
     try {
       if(navigator.share && (!navigator.canShare || navigator.canShare(payload))){
         await navigator.share(payload);
         record(button);
         return;
       }
     } catch(error){
       if(error.name==='AbortError')return;
     }
     try {
       await navigator.clipboard.writeText(url);
       record(button);
       feedback.textContent='Link copied!';
       reset=setTimeout(()=>{feedback.textContent='';},3200);
     } catch {
       const input=document.createElement('input');
       input.readOnly=true;
       input.value=url;
       input.setAttribute('aria-label','Link to '+button.dataset.title);
       input.onclick=()=>input.select();
       input.oncopy=e=>{
         if(e.isTrusted && input.selectionStart===0 && input.selectionEnd===url.length)record(button);
       };
       feedback.textContent='Select and copy the link below.';
       feedback.append(input);
       input.focus();
       input.select();
     }
   };
 }
}
function likeButton(p,preview=false) {
 return `<div class="post-actions"><button type="button" class="post-like" data-post="${esc(p.id)}" aria-pressed="false" aria-label="Like ${esc(p.title)}">
 <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.6 12.5C-2 6.5 6 0 12 6c6-6 14 0.5 8.4 6.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
 <span>Like</span><b></b></button><small role="status"></small>${shareButton(p)}${viewLabel("post:"+p.id)}${preview&&p.videos?.length===1?viewLabel("video:"+p.videos[0].src):""}</div>`;
}
function setupLikes(){
 const buttons=[...document.querySelectorAll('.post-like')];
 if(!buttons.length) return;
 const key='hereford-like-browser';
 let browser_id;
 try {
   browser_id=localStorage.getItem(key);
   if(!browser_id){localStorage.setItem(key,crypto.randomUUID());browser_id=localStorage.getItem(key);}
 } catch { browser_id=crypto.randomUUID(); }
 setupViews(browser_id);
 const versions=new Map();
 async function request(posts,desired){
   const response=await fetch('https://ceqelqrhugykwuydldwe.supabase.co/rest/v1/rpc/hereford_post_likes',{
     method:'POST',headers:{apikey:"sb_publishable_MMsZ7JCChiarkfO6G2Tj7w_sGl3QIUz",'Content-Type':'application/json'},
     body:JSON.stringify({posts,browser_id,desired}),signal:AbortSignal.timeout(45000)
   });
   if(!response.ok)throw Error('Likes unavailable');
   return response.json();
 }
 function show(button,row){
   button.setAttribute('aria-pressed',String(row.liked));
   button.querySelector('span').textContent=row.liked?'Liked':'Like';
   button.querySelector('b').textContent=row.total.toLocaleString();
   button.setAttribute('aria-label','Like '+button.dataset.title+', '+row.total+(row.total===1?' like':' likes'));
   button.nextElementSibling.textContent='';
 }
 async function refresh(){
   const ids=buttons.filter(b=>!b.disabled).map(b=>b.dataset.post);
   const before=new Map(versions);
   for(let i=0;i<ids.length;i+=50){
     try {
       for(const row of await request(ids.slice(i,i+50))){
         const id=row.post_id;
         if(versions.get(id)!==before.get(id))continue;
         for(const b of buttons)if(b.dataset.post===id&&!b.disabled)show(b,row);
       }
     }catch { /* Keep the last known totals. A tap can retry. */ }
   }
 }
 for(const b of buttons){
   b.dataset.title=b.getAttribute('aria-label').slice(5);
   b.onclick=async()=>{
     const id=b.dataset.post;
     versions.set(id,(versions.get(id)||0)+1);
     b.disabled=true;
     b.nextElementSibling.textContent='';
     try {
       const [row]=await request([id],b.getAttribute('aria-pressed')!=='true');
       show(b,row);
       try{localStorage.setItem('hereford-like-sync',String(Date.now()));}catch{}
     } catch { b.nextElementSibling.textContent='Couldn’t save. Tap to retry.'; }
     finally{ b.disabled=false; }
   };
 }
 refresh();
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
 window.addEventListener('storage',e=>{if(e.key==='hereford-like-sync')refresh();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
}
function latestCard(p,kind){return `<div class="post-preview"><a class="shared-event-card" href="highlights.html#${encodeURIComponent(p.id)}">${p.image?`<img class="shared-thumb" loading="lazy" src="${esc(p.image)}" alt="${esc(p.imageAlt||p.title)}">`:''}<span class="shared-event-copy"><small>${esc(day(p.date))} · ${kind}</small><strong>${esc(p.title)}</strong><small>${esc(p.summary)}</small></span><span aria-hidden="true">›</span></a>${likeButton(p,true)}</div>`;}
function home(){const now=new Date();const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');const upcoming=DATA.events.filter(e=>e.date>=today && !['Cancelled','Completed'].includes(e.status)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);const el=document.getElementById('shared-upcoming');if(el)el.innerHTML=upcoming.map(eventCard).join('')||'<p>No upcoming events are currently listed.</p>';const ann=document.getElementById('shared-announcements');if(ann)ann.innerHTML=DATA.announcements.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,2).map(p=>latestCard(p,'Announcement')).join('');const hi=document.getElementById('shared-highlights');if(hi)hi.innerHTML=DATA.highlights.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,2).map(p=>latestCard(p,'Wrestler spotlight')).join('');}
function schedule(){const main=document.getElementById('shared-calendar');if(!main)return;const q=new URLSearchParams(location.search);const selectedEvent=DATA.events.find(x=>x.id===q.get('event'));let cursor=selectedEvent?localDate(selectedEvent.date):new Date();cursor=new Date(cursor.getFullYear(),cursor.getMonth(),1);let filter='All';const categories=['All','Team','MJWL','YCYWL','Tournament','Postseason'];function render(){const y=cursor.getFullYear(),m=cursor.getMonth();const first=new Date(y,m,1).getDay(),last=new Date(y,m+1,0).getDate();const visible=DATA.events.filter(e=>{const d=localDate(e.date);return d.getMonth()===m&&d.getFullYear()===y&&(filter==='All'||e.category===filter)}).sort((a,b)=>a.date.localeCompare(b.date));main.innerHTML=`<div class="cal-toolbar"><button type="button" data-prev aria-label="Previous month">‹</button><h2>${monthLabel(y,m)}</h2><button type="button" data-next aria-label="Next month">›</button></div><div class="cal-filters" aria-label="Filter by league">${categories.map(c=>`<button type="button" data-filter="${c}" ${filter===c?'aria-pressed="true"':''}>${c}</button>`).join('')}</div><div class="cal-grid" role="group" aria-label="Month calendar">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<span class="cal-weekday">${d}</span>`).join('')}${Array.from({length:first},()=>'<span class="cal-empty"></span>').join('')}${Array.from({length:last},(_,i)=>{const n=i+1,ds=`${y}-${String(m+1).padStart(2,'0')}-${String(n).padStart(2,'0')}`,es=visible.filter(e=>e.date===ds);return `<button type="button" class="cal-day ${es.length?'has-events':''}" data-day="${ds}" aria-label="${day(ds)}: ${es.length} events"><b>${n}</b>${es.length?`<span class="cal-dot">${es.length} event${es.length>1?'s':''}</span>`:''}</button>`}).join('')}</div><h3 id="calendar-events-title">Events in ${monthLabel(y,m)}</h3><div class="shared-stack" id="monthly-events">${visible.length?visible.map(e=>`<details id="${esc(e.id)}" class="cal-event" ${selectedEvent&&e.id===selectedEvent.id?'open':''}><summary><span>${esc(day(e.date))}</span><strong>${esc(e.title)}</strong><small>${esc(e.category)}${e.status?' · '+esc(e.status):''}</small></summary><div class="cal-detail">${eventDetails(e)}</div></details>`).join(''):'<p>No events in this category for the selected month.</p>'}</div>`;main.querySelector('[data-prev]').onclick=()=>{cursor=new Date(y,m-1,1);render()};main.querySelector('[data-next]').onclick=()=>{cursor=new Date(y,m+1,1);render()};main.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render()});main.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{const items=[...main.querySelectorAll('.cal-event')];const ds=b.dataset.day;const filtered=visible.filter(e=>e.date===ds);main.querySelector('#calendar-events-title').textContent='Events on '+day(ds);main.querySelector('#monthly-events').innerHTML=filtered.length?filtered.map(e=>`<div class="cal-event cal-detail">${eventDetails(e)}</div>`).join(''):'<p>No scheduled events on this date.</p>';main.querySelectorAll('[data-day]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});if(selectedEvent){document.getElementById(selectedEvent.id)?.scrollIntoView({block:'nearest'});}}
render();}
function leagueSections(){const node=document.getElementById('shared-league-schedules');if(!node)return;const groups=[['Tournament','Preseason tournaments'],['MJWL','MJWL dual matches'],['YCYWL','YCYWL seeding events'],['Postseason','Postseason championships']];node.innerHTML=groups.map(([category,title])=>{const list=DATA.events.filter(e=>e.category===category).sort((a,b)=>a.date.localeCompare(b.date));return `<section class="shared-league-group"><h2>${esc(title)}</h2><div class="shared-stack">${list.map(e=>`<a class="shared-event-card" href="schedule.html?event=${encodeURIComponent(e.id)}"><span class="shared-event-date">${esc(day(e.date))}</span><span class="shared-event-copy"><strong>${esc(e.title)}</strong><small>${esc(e.location)}</small>${e.status?`<small class="event-status ${e.status==='Completed'?'done':''}">${esc(e.status)}</small>`:''}</span><span aria-hidden="true">›</span></a>`).join('')}</div></section>`}).join('');}
function highlightVideos(videos) {
  if (!videos?.length) return '';
  return `<div class="shared-feature-videos">
    ${videos.map(({src, label}) => `<figure>
      <figcaption>${esc(label)} ${viewLabel("video:"+src)}</figcaption>
      <video controls playsinline preload="none" aria-label="${esc(label)}" src="${esc(src)}">
        Your browser does not support embedded video.
      </video>
    </figure>`).join('')}
  </div>`;
}
function announcementPlacements(placements) {
  if (!placements?.length) return '';
  return `<h4>Hereford placements</h4><ul>${placements.map(placement => `<li>${esc(placement)}</li>`).join('')}</ul>`;
}
function highlights(){for(const [id,list,kind] of [['shared-announcements-all',DATA.announcements,'Announcement'],['shared-highlights-all',DATA.highlights,'Wrestler spotlight']]){const node=document.getElementById(id);if(!node)continue;node.innerHTML=list.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(p=>`<article id="${esc(p.id)}" class="card shared-feature"><span class="kicker">${esc(day(p.date))} · ${kind}</span><h3>${esc(p.title)}</h3>${String(p.body??"").split('\n\n').map(line=>`<p>${esc(line)}</p>`).join('')}${announcementPlacements(p.placements)}${p.teamLink?`<a href="${esc(p.teamLink)}">View our MJWL team photo and live record →</a>`:""}${p.additionalPhotos?`<div class="shared-feature-videos">`:""}${p.image?`<img loading="lazy" src="${esc(p.image)}" alt="${esc(p.imageAlt||p.title)}">`:''}${p.additionalPhotos?p.additionalPhotos.map(photo=>`<img loading="lazy" src="${esc(photo.image)}" alt="${esc(photo.alt)}">`).join("")+"</div>":""}${highlightVideos(p.videos)}${likeButton(p)}</article>`).join('')}
 const target=document.getElementById(location.hash.slice(1));
 if(target?.matches('.shared-feature')) target.scrollIntoView();
}
async function fetchPublishedCalendar(){
 try {
  const response=await fetch('https://ceqelqrhugykwuydldwe.supabase.co/rest/v1/rpc/hereford_public_calendar',{
   method:'POST',headers:{apikey:"sb_publishable_MMsZ7JCChiarkfO6G2Tj7w_sGl3QIUz",'Content-Type':'application/json'},body:'{}',
   cache:'no-store',signal:AbortSignal.timeout(3500),
  });
  if(!response.ok)return null;
  const events=await response.json();
  return Array.isArray(events)?events.map(event=>({
   ...event,time:event.time&&event.end?event.time+' – '+event.end:event.time,
  })):null;
 } catch {return null;}
}
async function init(){
 if(document.querySelector('[data-share-path]')){setupSectionShares();return;}
 try{const [r,events]=await Promise.all([fetch('site-content.json',{cache:'no-cache'}),fetchPublishedCalendar()]);if(!r.ok)throw Error('HTTP '+r.status);DATA=await r.json();DATA.events=events??[];home();schedule();leagueSections();highlights();setupSharing();setupLikes();if(events===null){for(const id of ['shared-upcoming','shared-calendar','shared-league-schedules']){const el=document.getElementById(id);if(el)el.textContent='The live season calendar is temporarily unavailable.';}}}catch(e){console.error('Unable to load shared website content:',e);for(const id of ['shared-upcoming','shared-announcements','shared-highlights','shared-calendar','shared-announcements-all','shared-highlights-all','shared-league-schedules']){const el=document.getElementById(id);if(el)el.textContent='Current information is temporarily unavailable. Please check back soon.';}}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();