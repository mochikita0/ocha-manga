
/* GA4キーイベント（分かりやすい名前で統一）:
   note_article_click=note記事クリック / purchase_link_click=購入リンククリック /
   want_to_read_add=読みたい登録 / manga_chinchiro_complete=チンチロ完走 */
const KEY_EVENT_MAP={work_note:'note_article_click',work_click:'note_article_click',weekly_note:'note_article_click',summary_note:'note_article_click',news_click:'note_article_click',feature_click:'note_article_click',affiliate_click:'purchase_link_click',chinchiro_note_click:'note_article_click',chinchiro_purchase_click:'purchase_link_click',chinchiro_complete:'manga_chinchiro_complete'};
function track(name, params={}){ if(window.__STAGING__) return; window.dataLayer=window.dataLayer||[];
  window.dataLayer.push({event:name,...params});
  const key=KEY_EVENT_MAP[name]; if(key) window.dataLayer.push({event:key,source_event:name,...params}); }
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SHELF_KEY='ocha-bookshelf-v1';
let WORKS=[],SUMMARIES=[],RELATED={},MOODS=[],ARTICLES=[],CREATORS=[],WEEKLY={};
let state={mood:'all',q:'',sort:'new',view:'card',shown:12,featCat:'all',featShown:3};
function shelf(){ try{return JSON.parse(localStorage.getItem(SHELF_KEY))||{want:[],read:[]}}catch(e){return{want:[],read:[]}} }
function saveShelf(s){ try{localStorage.setItem(SHELF_KEY,JSON.stringify(s))}catch(e){} updateShelfBadge(); }
function updateShelfBadge(){ const s=shelf(); const n=new Set([...(s.want||[]),...(s.read||[])]).size;
  const b=$('#shelfBadge'); if(b){ b.textContent=n; b.style.display=n?'inline-flex':'none'; } }
const byId=id=>WORKS.find(w=>w.id===id), byNo=no=>WORKS.find(w=>w.no===no);
const moodLabel=id=>(MOODS.find(m=>m.id===id)||{}).label||id;

async function load(){
  const [w,a,c]=await Promise.all(['data/works.json','data/articles.json','data/creators.json'].map(u=>fetch(u).then(r=>r.json())));
  WORKS=w.works.filter(x=>x.status==='published'); SUMMARIES=w.summaries||[]; RELATED=w.related||{}; MOODS=w.moods||[]; WEEKLY=w.weekly||{};
  ARTICLES=(a.articles||[]).filter(x=>x.published===true); CREATORS=c.creators||[];
  renderAll(); updateShelfBadge();
  window.__ochaWorksReady=true;
  window.dispatchEvent(new Event('ocha:works-ready'));
  const h=location.hash.replace('#',''); if(h) highlight(h);
}
function weeklyWork(){ const q=new URLSearchParams(location.search).get('weekly'); if(q) return byNo(+q); if(WEEKLY.manualNo) return byNo(WEEKLY.manualNo);
  const epoch=new Date(WEEKLY.epochMonday||'2026-12-21'); const weeks=Math.floor((Date.now()-epoch)/6048e5);
  return WORKS[((weeks%WORKS.length)+WORKS.length)%WORKS.length]; }
function renderWeekly(){ const w=weeklyWork(); if(!w)return;
  $('#weekly').innerHTML=`<div class="top"><img src="${w.image}" alt="${esc(w.title)} 紹介サムネイル">
   <div><span class="cat">今週の一冊</span><h3>${esc(w.title)}</h3><p class="author">${esc(w.author)}</p></div></div>
   <p class="catch">${esc(w.catch)}${/[。！？]$/.test(w.catch)?'':'。'}</p>
   <a class="btn" href="${w.note}" target="_blank" rel="noopener" data-track="weekly_note" data-work-id="${w.id}" data-work-no="${w.no}" data-link-location="weekly">紹介記事を読む →</a>`; }
function newsItems(){ const items=[];
  ARTICLES.forEach(a=>items.push({date:a.publishedAt,cat:a.categoryLabel,title:a.title,image:a.image,url:a.noteUrl,disabled:!a.noteUrl}));
  SUMMARIES.forEach(s=>items.push({date:s.publishedAt||'',cat:'まとめ記事',title:s.title,image:s.image,url:s.note,sort:s.no||0}));
  WORKS.forEach(w=>items.push({date:w.publishedAt||'',cat:'個別紹介',title:w.title,image:w.image,url:w.note,sort:w.no}));
  return items.sort((x,y)=>(y.date||'').localeCompare(x.date||'')||(y.sort||0)-(x.sort||0)).slice(0,5); }
function renderNews(){ const items=newsItems(); const el=$('#news');
  el.innerHTML=items.map(i=>{const inner=`<img src="${i.image}" alt="${esc(i.title)} サムネイル" loading="lazy"><div class="in"><span class="cat">${esc(i.cat)}</span> ${i.date?`<time>${i.date.replaceAll('-','/')}</time>`:''}<h3>${esc(i.title)}</h3><span class="read">${i.disabled?'（プレビュー：公開後にリンク）':'記事を読む →'}</span></div>`;
    return i.disabled?`<div class="ncard" aria-disabled="true">${inner}</div>`:`<a class="ncard" href="${i.url}" target="_blank" rel="noopener" data-track="news_click">${inner}</a>`;}).join('');
  $('#newsDots').innerHTML=items.map((_,i)=>`<button aria-label="新着${i+1}件目へ" data-i="${i}" class="${i?'':'on'}"></button>`).join('');
  $$('#newsDots button').forEach(b=>b.onclick=()=>{const c=el.children[+b.dataset.i]; el.scrollTo({left:c.offsetLeft-2,behavior:'smooth'});});
  el.onscroll=()=>{const i=Math.round(el.scrollLeft/(el.children[0].offsetWidth+12));
    $$('#newsDots button').forEach((b,j)=>b.classList.toggle('on',j===Math.min(i,items.length-1)));};
  // スワイプ後の誤タップ防止
  let sx=0,moved=false;
  el.addEventListener('pointerdown',e=>{sx=e.clientX;moved=false;});
  el.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-sx)>8)moved=true;});
  el.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false;}},true);
  $('#newsPrev').onclick=()=>el.scrollBy({left:-el.children[0].offsetWidth-12,behavior:'smooth'});
  $('#newsNext').onclick=()=>el.scrollBy({left:el.children[0].offsetWidth+12,behavior:'smooth'});
  el.tabIndex=0; el.setAttribute('aria-label','新着記事（左右キーで移動）');
  el.onkeydown=e=>{if(e.key==='ArrowRight')$('#newsNext').click(); if(e.key==='ArrowLeft')$('#newsPrev').click();};
}
function renderChips(){ $('#chips').innerHTML=MOODS.map(m=>{const n=m.id==='all'?WORKS.length:WORKS.filter(w=>w.moods.includes(m.id)).length;
  return `<button class="chip ${state.mood===m.id?'on':''}" data-mood="${m.id}">${esc(m.label)}（${n}）</button>`;}).join('');
  $$('#chips .chip').forEach(b=>b.onclick=()=>{state.mood=b.dataset.mood;state.shown=12;track('mood_filter',{mood:state.mood});renderChips();renderGrid();}); }
function filtered(){ let list=WORKS.filter(w=>(state.mood==='all'||w.moods.includes(state.mood)) &&
   (!state.q || (w.title+w.author+w.tags.join(' ')+w.catch).toLowerCase().includes(state.q.toLowerCase())));
  list.sort((a,b)=>state.sort==='new'?b.no-a.no:a.no-b.no); return list; }
function cardHTML(w){ const s=shelf(); const rel=(RELATED[w.no]||[]).map(r=>byNo(r.no)).filter(Boolean);
  const buyItems=[['kindle','Amazon Kindleで読む'],['paper','Amazonで紙の本を見る'],['rakutenBooks','楽天ブックスで見る'],['rakutenKobo','楽天Koboで読む']].filter(([k])=>w.links?.[k]?.url&&w.links[k].verified).map(([k,l])=>`<a class="btn sub buy-link" href="${w.links[k].url}" target="_blank" rel="noopener sponsored" data-track="affiliate_click" data-service="${k}" data-work-id="${w.id}" data-work-no="${w.no}" data-link-location="card">${l}</a>`).join('');
  const buy=buyItems?`<div class="buy"><p class="buy-head">購入先【広告・PR】</p>${buyItems}</div>`:'';
  return `<article class="card" id="${w.id}">
   <a class="thumb" href="${w.note}" target="_blank" rel="noopener" data-track="work_click" data-work-id="${w.id}" data-work-no="${w.no}" data-link-location="card_thumb"><img src="${w.image}" alt="${esc(w.title)} 紹介サムネイル" loading="lazy"></a>
   <div class="body"><h3>${esc(w.title)}</h3><p class="author">${esc(w.author)}</p><p class="catch">${esc(w.catch)}</p>
   <div class="tags">${w.moods.slice(0,3).map(m=>`<span>${esc(moodLabel(m))}</span>`).join('')}</div><div class="spacer"></div>
   <a class="btn main-btn" href="${w.note}" target="_blank" rel="noopener" data-track="work_note" data-work-id="${w.id}" data-work-no="${w.no}" data-link-location="card">noteで読む</a>${buy}
   <div class="shelf-btns"><button data-shelf="want" data-id="${w.id}" class="${s.want.includes(w.id)?'on':''}">♡ 読みたい</button>
   <button data-shelf="read" data-id="${w.id}" class="${s.read.includes(w.id)?'on':''}">✓ 読んだ</button></div>
   ${rel.length?`<div class="rel"><button data-rel="${w.id}" aria-expanded="false">関連作品を見る ▼</button>
     <div class="rel-list">${(RELATED[w.no]||[]).map(r=>{const t=byNo(r.no);return t?`<a href="#${t.id}" data-reljump="${t.id}"><img src="${t.image}" alt="${esc(t.title)} サムネイル" loading="lazy"><span>${esc(t.title)}<small>${esc(r.why)}</small></span></a>`:''}).join('')}</div></div>`:''}
   </div></article>`; }
function renderGrid(){ const list=filtered(); const show=list.slice(0,state.shown);
  $('#worksTitle').textContent=(state.mood!=='all'||state.q)?`検索結果 ${list.length}作品／全${WORKS.length}作品`:`すべての漫画（${WORKS.length}作品）`;
  const g=$('#grid'); g.className='grid'+(state.view==='list'?' list':'');
  g.innerHTML=show.length?show.map(cardHTML).join(''):'<p class="empty">条件に合う漫画が見つかりませんでした。気分やキーワードを変えてみてください。</p>';
  $('#moreWorks').style.display=list.length>state.shown?'inline-flex':'none';
  bindCards(); }
function bindCards(){ $$('[data-shelf]').forEach(b=>b.onclick=()=>{const s=shelf();const k=b.dataset.shelf,id=b.dataset.id;
    const adding=!s[k].includes(id);
    s[k]=adding?[...s[k],id]:s[k].filter(x=>x!==id); saveShelf(s);
    const w=byId(id); track(k==='want'?(adding?'want_to_read_add':'want_to_read_remove'):(adding?'read_add':'read_remove'),{work_id:id,work_no:w?w.no:'',link_location:'card'}); renderGrid(); renderShelf();});
  $$('[data-rel]').forEach(b=>b.onclick=()=>{const p=b.parentElement;p.classList.toggle('open');
    b.setAttribute('aria-expanded',p.classList.contains('open')); b.textContent=p.classList.contains('open')?'関連作品を閉じる ▲':'関連作品を見る ▼';});
  $$('[data-reljump]').forEach(a=>a.onclick=e=>{e.preventDefault();state.mood='all';state.q='';state.shown=Math.max(state.shown,12);
    const inp=$('#search'); if(inp)inp.value=''; renderChips(); renderGrid(); highlight(a.dataset.reljump); track('related_click',{work_id:a.dataset.reljump,link_location:'card'});});
  $$('[data-track]').forEach(a=>{ if(a.dataset.bound) return; a.dataset.bound='1';
    a.addEventListener('click',()=>track(a.dataset.track,{work_id:a.dataset.workId||'',work_no:a.dataset.workNo||'',service:a.dataset.service||'',summary_no:a.dataset.summaryNo||'',link_location:a.dataset.linkLocation||''})); }); }
function highlight(id){ const el=document.getElementById(id); if(!el){ // 表示外なら全件表示して再試行
    if(state.shown<WORKS.length){state.shown=WORKS.length;renderGrid();return highlight(id);} return; }
  el.scrollIntoView({behavior:'smooth',block:'center'}); el.classList.add('hl'); setTimeout(()=>el.classList.remove('hl'),2400); }
function renderFeatures(){ const sec=$('#featuresSec'); if(!sec||!ARTICLES.length){if(sec)sec.style.display='none';return;} sec.style.display='';
  const cats=[['all','すべて'],['creator','漫画家特集'],['theme','テーマ別'],['reread','40代読み返し'],['column','漫画コラム']];
  const avail=cats.filter(([k])=>k==='all'||ARTICLES.some(a=>a.category===k));
  $('#featTabs').innerHTML=avail.map(([k,l])=>`<button class="tab ${state.featCat===k?'on':''}" data-cat="${k}">${l}</button>`).join('');
  $$('#featTabs .tab').forEach(b=>b.onclick=()=>{state.featCat=b.dataset.cat;state.featShown=3;renderFeatures();});
  const list=ARTICLES.filter(a=>state.featCat==='all'||a.category===state.featCat)
    .sort((x,y)=>(y.publishedAt||'').localeCompare(x.publishedAt||''));
  $('#feats').innerHTML=list.slice(0,state.featShown).map(a=>{const inner=`<img src="${a.image}" alt="${esc(a.title)} サムネイル" loading="lazy"><div><span class="cat">${esc(a.categoryLabel)}</span> <time>${(a.publishedAt||'').replaceAll('-','/')}</time><h3>${esc(a.title)}</h3>${a.noteUrl?'':'<small>（プレビュー：公開後にリンク）</small>'}</div>`;
    return a.noteUrl?`<a class="feat" href="${a.noteUrl}" target="_blank" rel="noopener" data-track="feature_click">${inner}</a>`:`<div class="feat disabled">${inner}</div>`;}).join('')
    ||'<p class="empty">このカテゴリーの記事はまだありません。</p>';
  $('#moreFeats').style.display=list.length>state.featShown?'inline-flex':'none'; }
function renderSummaries(){ $('#summaries').innerHTML=SUMMARIES.map(s=>`<article class="card">
  <a class="thumb" href="${s.note}" target="_blank" rel="noopener"><img src="${s.image}" alt="${esc(s.title)} サムネイル" loading="lazy"></a>
  <div class="body"><h3>${esc(s.title)}</h3><p class="catch">${esc(s.desc)}</p><div class="spacer"></div>
  <a class="btn main-btn" href="${s.note}" target="_blank" rel="noopener" data-track="summary_note" data-summary-no="${s.no||''}" data-link-location="summary">noteで読む</a></div></article>`).join(''); }
function renderShelf(){ const s=shelf(); const ids=[...new Set([...s.want,...s.read])];
  $('#shelfList').innerHTML=ids.length?ids.map(id=>{const w=byId(id);return w?`<p><a href="#${w.id}" data-reljump="${w.id}">${esc(w.title)}</a>（${s.read.includes(id)?'読んだ':'読みたい'}）</p>`:''}).join('')
   :'<p class="empty">まだ保存した漫画はありません。気になる作品の「読みたい」を押すと、ここに集まります。</p>';
  $('#shelfCount').textContent=ids.length?`保存中 ${ids.length}作品（読みたい ${s.want.length}／読んだ ${s.read.length}）`:'';
  bindCards(); }
function renderAll(){ renderWeekly(); renderNews(); renderChips(); renderGrid(); renderFeatures(); renderSummaries(); renderShelf();
  let searchTimer=null;
  $('#search').oninput=e=>{state.q=e.target.value.trim();state.shown=12;renderGrid();
    clearTimeout(searchTimer); if(state.q) searchTimer=setTimeout(()=>track('search',{search_term:state.q,result_count:filtered().length}),800);};
  $('#sortBtn').onclick=()=>{state.sort=state.sort==='new'?'old':'new';$('#sortBtn').textContent='並び順：'+(state.sort==='new'?'新しい順':'古い順');renderGrid();};
  $('#viewBtn').onclick=()=>{state.view=state.view==='card'?'list':'card';$('#viewBtn').textContent=state.view==='card'?'リスト表示':'カード表示';renderGrid();};
  $('#moreWorks').onclick=()=>{state.shown+=12;renderGrid();};
  const mf=$('#moreFeats'); if(mf) mf.onclick=()=>{state.featShown+=6;renderFeatures();};
  const sb=$('#shelfBtn'); if(sb)sb.onclick=()=>$('#shelfSec').scrollIntoView({behavior:'smooth'}); }
/* チンチロ（assets/chinchiro.js）連携用 */
window.OchaShelf={works:()=>WORKS,shelf,saveShelf,renderShelf,renderGrid,track};
document.addEventListener('DOMContentLoaded',load);
