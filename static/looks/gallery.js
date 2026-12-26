'use strict';
const {themes,palettes,pages,news,hit,titles,icons}=window.SONGCLUB;
const $=s=>document.getElementById(s);
const S={view:0,theme:0,page:0,button:0,thread:[],mode:'menu',device:0,natural:false,news:3,profile:0,site:0,search:'',picked:false};
const screens=['圖文選單','公告小卡','頭像封面','社團網站'];
const hints=['試按選單後，回 LINE 群組投票。','點選橫幅切換公告，個人資料已隱藏。','點開圖片看細節，也可以切換查看歡迎圖和簡介。','這裡收錄了 2026 Q4 部分作品，可以搜尋歌名或歌手。'];

const iconPaths=[
 'M4 4H20V20H4ZM4 10H20M12 10V20',
 'M4 12V6H20V18H10L5 21V18H4ZM8 10H16M8 14H12',
 'M4 5H20V19H4ZM4 16L9 11L14 16L17 13L20 16M15 9H15.2',
 'M4 5H20V19H4ZM4 10H20M7 7.5H7.1M10 7.5H10.1',
 'M17 17L22 22M19 11A8 8 0 1 1 3 11A8 8 0 1 1 19 11M7 11H15M11 7V15',
 'M17 17L22 22M19 11A8 8 0 1 1 3 11A8 8 0 1 1 19 11'
];
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" height="22" width="22"><path d="${iconPaths[k]}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const active=v=>`aria-pressed="${!!v}"`;
const press=(cmd,txt,cls='',extra='')=>`<button type="button" class="${cls}" data-do="${cmd}" ${extra}>${txt}</button>`;
const pic=(i,key)=>`./img/${themes[i].key}/${key}.${key.startsWith('menu-')?'jpg':key.startsWith('symbol-')?'svg':'webp'}?v=relay6`;
const img=(i,key,alt='',css='',lazy=false)=>`<img class="${css}" src="${pic(i,key)}" alt="${alt}" ${lazy?'loading="lazy"':''} draggable="false">`;
const noticeZone=(i,j)=>(i?[0,1,1,2,2,1,0,2,2,2,1,0]:[0,1,0,2,1,0,1,2,2,2,0,1])[j];
function sectionFor(i){
 if(S.view===0)return S.page;
 if(S.view===1)return noticeZone(i,S.news);
 if(S.view===3)return [1,1,2,0,0][S.site];
 return 0;
}
const colors=(i,p=sectionFor(i))=>Object.entries(palettes[i][p]).filter(([,v])=>v[0]==='#').map(([k,v])=>`--${k==='base'?'baseMenu':k==='tile'?'tileColor':k}:${v}`).join(';');
const label=i=>`${i+1} ${themes[i].name}`;
function artPic(i,key,alt,css='widepic'){return press(`zoom:${i}:${key}`,img(i,key,alt),css,`aria-label="放大${alt}"`)}
const round=(i,k)=>`<span class="roundPic">${img(i,'symbol-'+k)}</span>`;
const profileNames=['商業簡介','歡迎圖','清單小圖'];
const siteTabs=['首頁','作品','精選輯','規則','評審'];
const pieces=[
 ['Normal','BTS','12/7',true],['Yellow','Coldplay','12/7'],['Fix You','Coldplay','12/7'],
 ['Let Her Go','Passenger','12/7',true],['Party in the USA','Miley Cyrus','11/30',true],
 ['I Lived','OneRepublic','11/30'],['Underneath the Tree','Kelly Clarkson','11/16',true],
 ['Wellerman','Nathan Evans','11/16',true],['Coffee','beabadoobee','11/9'],['Espresso','Sabrina Carpenter','11/9',true]
];
const actionButton=(i,text,cmd,mod='')=>{
 const [kind,a,b]=cmd.split(':');
 const id=kind==='line'?(a==='tasks'?0:4):kind==='menu'?icons[a][b]:kind==='news'?[10,7,4,4,13,14,2,13,4,4,5,7][a]:kind==='web'?[0,6,4,11,4][a]:9;
 return press(cmd,img(i,'symbol-'+id,'','btnIcon')+'<span>'+text+'</span>','action'+mod)
};
const actions=(i,...opts)=>`<div class="wrapbtn">${opts.map(([txt,cmd],k)=>actionButton(i,txt,cmd,k?' alt':'')).join('')}</div>`;
const replies=[
 [
 ['我的任務','查看每週進度，或繼續專任評審任務。',['任務卡片','line:tasks'],['我的評選','line:enter']],
 ['選曲','看看這季的題目，找一首想唱的歌。',['本季安排','menu:1:1'],['找唱過的歌','web:1']],
 ['交歌','私訊小幫手貼上作品連結，就能交歌。',['看作品集','web:1'],['交歌規則','web:3']],
 ['寫心得','寫下練唱時的新發現，或想分享給大家的話。',['回顧作品','web:1'],['回到 TO DO','menu:0:0']],
 ['專任評審選 MVP','W6 試用，網頁和 LINE 共用此分頁的草稿。',['網頁評審','web:4'],['LINE 評審','line:enter'],['MVP 精選輯','web:2']],
 ['請假','每季前 3 次請假不扣點。',['獎章與點數','news:9'],['請假規則','web:3']]
 ],[
 ['作品集','找一首想聽的歌，或看看歷週 MVP。',['全部作品','web:1'],['MVP 精選輯','web:2']],
 ['本季安排','開季日程、主題和休季資訊。',['開季預告','news:11'],['休季通知','news:10']],
 ['出題','先想好主題，再補上選曲方向和說明。',['看出題規則','web:3'],['下週預告','news:1']],
 ['我的資料','回顧自己參加的活動與季末結算。',['季末結算','news:9'],['活動狀態','menu:2:0']],
 ['社團公告','週報、下週預告和頒獎訊息。',['本週週報','news:0'],['主題週 MVP','news:3']],
 ['社團指南','新來的朋友，從一首喜歡的歌開始。',['歡迎圖','profile:1'],['社團規則','web:3']]
 ],[
 ['驚喜活動','選玩法、收任務、欣賞作品。',['選玩法','menu:2:1'],['活動說明','menu:2:4']],
 ['選玩法','交換歌曲、合唱，或這次不參加配對。',['玩法投票','news:4'],['合唱配對','news:6']],
 ['交換歌曲','推薦兩首歌，再從收到的兩首中挑一首唱。',['收到任務','news:5'],['看活動規則','web:3']],
 ['驚喜 MVP','欣賞驚喜作品，選出喜歡的演唱。',['票選小卡','news:7'],['得獎揭曉','news:8']],
 ['活動說明','想聽別人唱你點的歌，還是想一起合唱？',['交換歌曲','news:5'],['合唱配對','news:6']],
 ['驚喜作品集','找找大家的翻唱作品和歷週精選。',['翻唱作品','web:1'],['得獎揭曉','news:8']]
 ]
];
const timeLabel=()=>new Intl.DateTimeFormat('zh-TW',{hour:'numeric',minute:'2-digit',hour12:true}).format(new Date());
const openedAt=timeLabel();
const chatIcon=name=>`<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${({
 keyboard:'<rect x="1.5" y="4.5" width="21" height="15" rx="2.8"/><path d="M5 9h.3m3 0h.3m3 0h.3m3 0h.3m3 0h.3M5 12h.3m3 0h.3m3 0h.3m3 0h.3m3 0h.3M8 15.4h8"/>',
 fold:'<path d="M6 9l6 6 6-6"/>',
 erase:'<path d="M3 6h18M9 5V3h6v2M6 6l1 14q0 1 1 1h8q1 0 1-1l1-14M10 10v7m4-7v7"/>',
 grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>'
})[name]}</svg>`;
const sendTurn=(entry)=>{
 S.thread.push({...entry,time:timeLabel()});
 if(S.thread.length>12)S.thread.shift();
};
function richReply(i,p,j){
 const [heading,desc,...buttons]=replies[p][j];
 return `<div class="stage message quickCard"><div class="reply"><div class="relayHead"><div><small>${pages[p]}</small><strong>${heading}</strong></div>${img(i,'symbol-'+(15+p),'','scene')}</div><p>${desc}</p>${actions(i,...buttons)}</div></div>`
}
const helperFace=i=>press('profile:0',img(i,'avatar','','chatFace'),'chatAvatar','aria-label="看英唱小幫手的個人檔案"');
function turn(i,entry){
 if(entry.relay)return relayTurn(i,entry);
 const {p,j,notice,text,time}=entry;
 const zone=notice==null?p:noticeZone(i,notice);
 const content=notice==null?richReply(i,p,j):noticeCard(i,notice);
 return `<div class="exchange">
 <div class="sentLine"><small>已讀<br>${time}</small><span>${lineInk(text)}</span></div>
 <div class="fromHelper">${helperFace(i)}<div class="chatCard ${themes[i].key} zone-${zone}" style="${colors(i,zone)}">${content}</div><time>${time}</time></div>
 </div>`
}
function menu(i){
 const p=S.page,j=S.button,src='menu-'+['daily','club','surprise'][p];
 const areas=hit[i][p].map(([k,x,y,w,h])=>{
 const tab=k>=6,picked=k===j&&S.picked,title=tab?pages[k-6]:titles[p][k];
 return press(tab?`tab:${k-6}`:`menu:${p}:${k}`,'','hot'+(picked?' pick':''),
 `style="left:${x/5}%;top:${y/3.372}%;width:${w/5}%;height:${h/3.372}%" aria-label="${title}" ${active(tab?k-6===p:picked)}`)
 }).join('');
 const open=S.mode==='menu';
 const bar=chatTrial.active?relayNav(i):S.mode==='text'?`<form class="localComposer" autocomplete="off">
 ${press('chat:open',chatIcon('grid'),'keyboard','aria-label="回到圖文選單"')}
 <input type="text" placeholder="試打「選曲」" maxlength="24" enterkeyhint="send" aria-label="輸入選單功能名稱" autocomplete="off" autocorrect="off" spellcheck="false">
 <button type="submit" class="tryBtn" data-do="chat:try">試送</button></form>`
 :`<div class="menuBar">
 ${press('chat:text',chatIcon('keyboard'),'keyboard','aria-label="試打選單指令"')}
 ${press(open?'chat:fold':'chat:open',pages[p]+chatIcon('fold'),'foldMenu',`aria-expanded="${open}" aria-controls="menu${i}" aria-label="${open?'收合':'展開'}${pages[p]}選單"`)}
 </div>`;
 return `<div class="lineChat${chatTrial.active?' activeRelay':''}" aria-label="LINE 聊天室模擬">
 <header class="chatTitle">
 ${press('profile:0','英唱小幫手','chatName','aria-label="查看英唱小幫手的頭像與封面"')}<span>${chatTrial.active?'LINE 試用':'預覽'}</span>
 <div class="roomTools">${!chatTrial.active&&judging.saved?lineBtn('resume','續評','resumeMini'):''}${S.thread.length?press('chat:reset',chatIcon('erase'),'resetRoom','title="清空模擬對話" aria-label="清空模擬對話"'):''}
 ${chatTrial.active?'':press(`zoom:${i}:${src}`,svg(4),'zoomBtn','title="放大選單" aria-label="放大選單"')}</div></header>
 <div class="chatStream" tabindex="0" role="region" aria-label="模擬對話">
 <div class="chatLog"><div class="chatDay">今天</div>
 <div class="fromHelper greeting">${helperFace(i)}<span>嗨，今天想唱什麼歌？</span><time>${openedAt}</time></div>
 ${S.thread.map(m=>turn(i,m)).join('')}
 </div></div>
 <div class="viewMenu" id="menu${i}" role="group" aria-label="${pages[p]}選單" ${open?'':'hidden'}>${img(i,src,`${themes[i].name} ${pages[p]}選單`)}${areas}</div>
 ${bar}</div>`
}
const notices=[
 ['這週想唱什麼？','看看本週主題，聽聽上週的得獎作品。',['本週練唱','menu:0:0'],['上週 MVP','news:3']],
 ['下週的歌，先挑起來','週五先看下週題目，選曲到週一 23:59。',['去選曲','menu:0:1'],['出題說明','menu:1:2']],
 ['專任評審','聽完這週的投稿，再選出 MVP、寫下講評。',['網頁評審','web:4'],['評審規則','web:3']],
 ['主題週得獎作品','評審每週最多選兩位 MVP，各得一枚獎章。',['MVP 精選輯','web:2'],['全部作品','web:1']],
 ['這次想玩哪一種？','選交換歌曲、合唱，或這次不參加配對。',['交換歌曲','news:5'],['合唱配對','news:6']],
 ['收到兩首推薦','挑一首想唱的歌，完成一首完整翻唱。',['選曲','menu:0:1'],['活動說明','menu:2:4']],
 ['一起完成一首歌','和夥伴討論曲目與分工，一起完成合唱。',['選曲','menu:0:1'],['活動說明','menu:2:4']],
 ['聽聽大家的驚喜作品','每人最多 2 票，不能投自己。可自由參加。',['欣賞作品','web:1'],['評選規則','web:3']],
 ['驚喜活動得獎作品','活動作品累積 3 票就能獲得 MVP。',['看大家的作品','web:1'],['活動說明','menu:2:4']],
 ['獎章與點數','每 4 枚獎章可兌換 1 點。',['下季日程','news:11'],['回顧作品','web:1']],
 ['大家辛苦了','休季期間不用選曲、交歌或填心得。下季見！',['下季日程','news:11'],['季末結算','news:9']],
 ['準備一起唱歌','開季當天會鎖定本季題目。想調整題目和選曲方向，可以先找小幫手。',['準備題目','menu:1:2'],['查看週報','news:0']]
];
function noticeCard(i,j){
 const [headline,body,...options]=notices[j];
 let info=`<h3>${headline}</h3><p>${body}</p>`;
 if(j===9){
 info=`<div class="total"><h3>目前可用　•• 點</h3><span>個人私訊</span></div>
 <div class="stats">${['MVP','新增獎章','請假折抵'].map((m,k)=>`<div><b>${m}</b><strong>••</strong> <small>${['次','枚','點'][k]}</small></div>`).join('')}</div>
 <p>4 枚獎章換 1 點。1 點可折抵一次超額請假。</p>
 <p class="mini">每季前 3 次請假不扣點，點數可延用到下季。</p>
 ${actionButton(i,'準備下季題目','menu:1:2',' full')}
 <div class="pair">${[['下季日程與放假','news:11'],['大家下季題目','menu:1:1'],['回顧這季作品','web:1'],['獎章與請假','web:3']].map(([a,b])=>actionButton(i,a,b,' alt')).join('')}</div>`;
 }else{
 if(j===3)info+=`<div class="awardInfo">${round(i,4)}<div><strong>Normal</strong><small>BTS　·　2026 Q4 得獎曲目</small></div></div>`;
 if(j===7)info+=`<div class="awardInfo">${round(i,13)}<div><strong>驚喜 MVP</strong><small>作品累積 3 票即可獲獎</small></div></div>`;
 info+=actions(i,...options);
 }
 return `<div class="stage artshow">${artPic(i,'news-'+j,news[j],'headpic')}<div class="cardIntro">${info}</div></div>`;
}
function announcement(i){
 const j=S.news;
 return `${noticeCard(i,j)}
 <h3 class="panelHeading">更多公告</h3><div class="strip">${[0,1,2,3,4,5,6,7,8,9,10,11].filter(k=>k!==j).map(k=>press('news:'+k,img(i,'news-'+k,news[k],'',true),'',`aria-label="看${news[k]}"`)).join('')}</div>`;
}
function bio(i){
 const block=S.profile===0?`<div class="stack">${['本週練唱','作品集','驚喜活動'].map((k,j)=>artPic(i,'profile-'+j,k)).join('')}</div>`:S.profile===1?artPic(i,'welcome','歡迎來唱歌'):['本週練唱','作品集','驚喜活動'].map((k,j)=>press('tab:'+j,`${img(i,'item-'+j)}<div><b>${k}</b><span>${['選曲、交歌、寫心得','聽聽大家的翻唱','交換歌曲與驚喜 MVP'][j]}</span></div>`,'brandEntry')).join('');
 return `<div class="stage">${artPic(i,'cover','英唱小幫手封面')}<div class="person">${artPic(i,'avatar','英唱小幫手頭像','avatarBtn')}<h3>英唱小幫手</h3></div><div class="members"><nav aria-label="小幫手簡介">${profileNames.map((k,j)=>press('profile:'+j,k,'',active(S.profile===j))).join('')}</nav>${block}</div></div>`
}
const chosenWeek='2026Q4-W6';
const publicSource='../appreciate.html';
const offlineWeek=null;
const weekFeed={phase:'idle',label:'',title:''};
let tracks=[];
const providers=new Map([
 ['m.starmakerstudios.com','StarMaker'],['starmaker.onelink.me','StarMaker'],
 ['drive.google.com','Google Drive'],['party-work-share.fe.joyparty.tw','JoyParty'],
 ['catchitin.notion.site','Notion']
]);
function readPublishedWeek(html){
 const marker=/\bREV\s*=\s*(?=\{\s*"cur"\s*:)/.exec(html);
 if(!marker)throw Error('Public week list missing');
 const start=marker.index+marker[0].length;
 let depth=0,quoted=false;
 for(let pos=start;pos<html.length;pos++){
 const c=html[pos];
 if(quoted&&c==='\\'){pos++;continue}
 if(c==='"'){quoted=!quoted;continue}
 if(quoted)continue;
 if(c==='{')depth++;
 if(c==='}'&&--depth===0){
 const data=JSON.parse(html.slice(start,pos+1));
 return data.weeks.find(w=>w.k===chosenWeek)
 }
 }
 throw Error('Week list incomplete')
}
function safeEntry(c,n){
 if(c.status!=='已提交'||typeof c.member!=='string'||!/^[a-z][a-z\d ._-]*$/i.test(c.member)||
 ![c.song,c.note,c.link].every(value=>typeof value==='string'&&value.trim()))throw Error('Missing public fields');
 const u=new URL(c.link);
 if(u.protocol!=='https:'||u.username||u.password||u.port||!providers.has(u.hostname))throw Error('Unknown work link');
 const split=c.song.lastIndexOf(' - ');
 return {name:c.member,song:split>0?c.song.slice(0,split):c.song,artist:split>0?c.song.slice(split+3):'',
 note:c.note,link:c.link,platform:providers.get(u.hostname),index:n,pass:true,reason:'',comment:'',seen:false}
}
function setPublicWeek(w){
 if(!w||w.k!==chosenWeek||w.st!=='已截稿'||w.combined||!Array.isArray(w.cards)||!w.cards.length)throw Error('Unavailable week');
 const entries=w.cards.map(safeEntry);
 if(new Set(entries.map(t=>t.name)).size!==entries.length)throw Error('Unexpected duplicate submission');
 tracks=entries;
 weekFeed.label=[w.se,w.week_label].join(' · ');weekFeed.title=String(w.theme||'');
 weekFeed.phase='ready'
}
async function requestWeek(){
 if(weekFeed.phase!=='idle')return;
 weekFeed.phase='loading';
 const ctl=new AbortController();
 const timeout=setTimeout(()=>ctl.abort(),12000);
 try{
 if(offlineWeek)setPublicWeek(offlineWeek);
 else{
 const res=await fetch(publicSource,{credentials:'omit',mode:'same-origin',redirect:'error',referrerPolicy:'no-referrer',cache:'no-cache',signal:ctl.signal});
 if(!res.ok)throw Error('Public source unavailable');
 setPublicWeek(readPublishedWeek(await res.text()))
 }
 restoreTrial();
 }catch{weekFeed.phase='error'}
 finally{clearTimeout(timeout)}
 if(S.view===3&&S.site===4)updateReview();
 if(chatTrial.active)finishRelayLoad()
}
function reviewSourceUrl(){
 return (offlineWeek?offlineWeek.source:publicSource)+'#'+chosenWeek
}
function loadingWeek(){
 const unavailable=weekFeed.phase==='error';
 return `<div class="reviewPane"><div class="emptyTracks" role="status">
 <h3>作品評審</h3><p>${unavailable?'目前讀不到這週的公開作品。':'正在讀取這週的公開作品…'}</p>
 ${unavailable?press('judge:retry','重新讀取')+` <a href="${reviewSourceUrl()}" target="_blank" rel="noopener noreferrer">看作品欣賞頁</a>`:''}
 </div></div>`
}

const formatText=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const reviewGlyph=key=>`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${({
 link:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 copy:'M10 8h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2ZM5 16H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1',
 check:'M4 12l5 5L20 6',
 phone:'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18.5h2',
 tablet:'M6 2.5H18a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2ZM11 18.5h2',
 desktop:'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 21h8m-4-4v4',
 both:'M3 4h18v16H3ZM12 4v16'
})[key]}"/></svg>`;
const judging={
 picks:[null,null],filter:0,brief:false,expanded:new Set(),speech:'',step:'listen',
 saved:null,confirmed:null,stored:true,active:0,returnTrack:null
};
const causes=[
 ['長度不足','未達主歌副歌共2分鐘'],
 ['心得不符','心得或有感歌詞無效'],
 ['不符題目','不符合主題要求']
];
const selectedCount=()=>judging.picks.filter(n=>n!==null).length;
const rejected=()=>tracks.filter(t=>!t.pass);
const trialKey='club-looks:judge:v1:'+chosenWeek;
const sameDraft=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const keyOf=t=>JSON.stringify([t.name,t.song,t.artist]);
function collectTrial(){
 return {
 slots:judging.picks.map(n=>n===null?null:keyOf(tracks[n])),
 speech:judging.speech,
 rows:tracks.map(t=>[keyOf(t),t.pass?'':t.reason,judging.picks.includes(t.index)?t.comment:'']).sort((a,b)=>a[0].localeCompare(b[0]))
 }
}
function validDraft(data){
 if(!data||typeof data.speech!=='string'||!Array.isArray(data.rows)||data.rows.length!==tracks.length||
 !Array.isArray(data.slots)||data.slots.length!==2||new Set(data.slots.filter(k=>k!==null)).size!==data.slots.filter(k=>k!==null).length)return false;
 if(!tracks.every(t=>data.rows.some(row=>Array.isArray(row)&&row.length===3&&row[0]===keyOf(t)&&typeof row[1]==='string'&&typeof row[2]==='string')))return false;
 return data.slots.every(key=>key===null||data.rows.some(row=>row[0]===key&&row[1]===''))
}
function useTrial(data){
 if(!validDraft(data))return false;
 judging.speech=data.speech;
 judging.picks=data.slots.map(key=>key===null?null:tracks.findIndex(t=>keyOf(t)===key));
 for(const t of tracks){
 const [,reason,comment]=data.rows.find(row=>row[0]===keyOf(t));
 Object.assign(t,{pass:!reason,reason,comment:judging.picks.includes(t.index)?comment:''})
 }
 return true
}
function restoreTrial(){
 try{
 const saved=JSON.parse(sessionStorage.getItem(trialKey)||'null');
 if(!saved)return;
 if(!validDraft(saved.draft)||saved.confirmed&&!validDraft(saved.confirmed)){
 flash('名單有變動，這次從空白評選開始。');return
 }
 useTrial(saved.draft);judging.saved=collectTrial();
 if(Array.isArray(saved.opened))tracks.forEach(t=>t.seen=saved.opened.includes(keyOf(t)));
 judging.confirmed=saved.confirmed||null;
 if(judging.confirmed&&sameDraft(judging.confirmed,judging.saved))judging.step='done';
 else judging.step='notes'
 }catch{judging.stored=false}
}
function keepTrial(){
 try{
 if(!judging.saved)sessionStorage.removeItem(trialKey);
 else sessionStorage.setItem(trialKey,JSON.stringify({draft:judging.saved,confirmed:judging.confirmed,opened:tracks.filter(t=>t.seen).map(keyOf)}));
 judging.stored=true
 }catch{judging.stored=false}
}
function trialStatus(){
 const now=collectTrial();
 if(!judging.saved)return judging.speech||selectedCount()||rejected().length?'尚未儲存':'尚未評選';
 if(!sameDraft(now,judging.saved))return '變更未儲存';
 if(!judging.stored)return '僅暫存於本頁';
 return judging.confirmed?(sameDraft(judging.confirmed,now)?'試選已完成':'修改稿待確認'):'草稿已儲存'
}
function saveTrial(){
 judging.saved=collectTrial();
 keepTrial();
 updateTrialLabels()
}
function updateTrialLabels(){
 const status=trialStatus();
 document.querySelectorAll('.trialState').forEach(el=>el.textContent=status);
 document.querySelectorAll('.relayDoor').forEach(el=>el.textContent=relayLabel())
}
function resetTrial(){
 S.thread=S.thread.filter(x=>!x.relay);chatTrial.action=null;chatTrial.edit=null;chatTrial.origin='';chatTrial.active=false;
 tracks.forEach(t=>Object.assign(t,{pass:true,reason:'',comment:'',seen:false}));
 Object.assign(judging,{picks:[null,null],filter:0,brief:false,speech:'',saved:null,confirmed:null,expanded:new Set(),step:'listen',returnTrack:null});
 keepTrial()
}
function duplicateText(data){
 const squash=s=>s.replace(/\s+/g,'');
 const a=squash(data.speech);
 return a.length>=8&&data.rows.some(([,reason,s])=>{
 const b=squash(s);return !reason&&b.length>=8&&(a.includes(b)||b.includes(a))
 })
}
const isReceipt=()=>['done','result','post'].includes(judging.step);
const judgeBtn=(action,label,cls='',attrs='')=>press('judge:'+action,label,cls,attrs);
const changeBtn=(action,label,cls='')=>judgeBtn(action,label,'juryBtn '+cls);
function paperField(field,n,label,txt,example,rows=3){
 return `<label class="judgeEntry">${label}<small>選填</small><textarea rows="${rows}" data-field="${field}" data-track="${n}" placeholder="${example}" autocomplete="off">${formatText(txt)}</textarea></label>`
}
function seasonHero(i){
 const title=({listen:'作品評審',notes:'我的評選',check:'送出前確認',done:'作品評審',post:'公告預覽',result:'評選結果'})[judging.step];
 const stars= i?`<div class="band">${img(i,'symbol-16')}${img(i,'symbol-15')}${img(i,'symbol-17')}</div>`:
 `<div class="onAir">${img(i,'symbol-16')}${img(i,'symbol-15')}</div>`;
 return `<div class="concert">
 <div class="headline"><div class="season">${formatText(weekFeed.label)}</div><h3>${title}</h3></div>
 <div aria-hidden="true" class="concertArt">${stars}</div></div>
 <div class="trialCaption"><span><b>試用</b> <span class="trialState">${trialStatus()}</span></span>${handoffButton()}</div>`
}
function stepStrip(){
 if(isReceipt())return '';
 const tabs=[['listen','聽作品'],['notes','我的評選'],['check','送出前確認']];
 return `<nav class="juryNav" aria-label="評審步驟">${tabs.map(([action,label],j)=>judgeBtn(action,`<b>${j+1}</b>${label}`,'',judging.step===action?'aria-current="step"':'')).join('')}</nav>`
}
function previewNotes(i){
 const slots=judging.picks.map((n,k)=>judgeBtn((n===null?'choose:':'edit:')+k,
 `<span>MVP ${k+1}</span><b>${n===null?'選人':formatText(tracks[n].name)}</b>`,'miniSlot'+(n===null?'':' isFilled')));
 return `<div class="quickJury">${slots.join('')}${judgeBtn('speech',`${img(i,'symbol-3')}<span>評審感言<b>遺珠與回應</b></span>`,'noteKey')}</div>`
}
function ballotRow(i,record){
 const {index:n,pass,reason,comment,seen}=record;
 const {name,song,artist,note,link,platform}=record;
 const selected=judging.picks.includes(n);
 const letters=Array.from(note),long=letters.length>60||note.split('\n').length>3;
 const short=judging.brief&&long&&!judging.expanded.has(n);
 const snippet=short?letters.slice(0,55).join('').split('\n').slice(0,3).join('\n').trimEnd()+'…':note;
 const action=(task,text,css,extra='')=>press('judge:'+task+':'+n,text,css,extra);
 const copy=action('copy',reviewGlyph('copy'),'copyWork',`aria-label="複製 ${formatText(name)} 的作品連結" title="複製作品連結"`);
 return `<article class="trackRow${selected?' pickedTrack':''}" data-track="${n}" aria-label="${formatText(name)} 翻唱 ${formatText(song)}">
 <header class="trackTitle"><div class="numberCover">${String(n+1).padStart(2,'0')}</div>
 <div class="songDetails"><h4>${formatText(song)}</h4><p><b>${formatText(name)}</b> 翻唱${artist?` <span>· ${formatText(artist)}</span>`:''}</p></div></header>
 <div class="workLinks"><a data-work="${n}" href="${formatText(link)}" rel="noopener noreferrer" target="_blank" referrerpolicy="no-referrer" aria-label="在 ${platform} 開啟 ${formatText(name)} 的作品 ${formatText(song)}（新分頁）">${reviewGlyph('link')}<span>聽作品<small>${platform}</small></span></a>${copy}
 ${seen?'<span class="openedMark">已開啟</span>':''}</div>
 <div class="reflection"><strong>練唱心得</strong><p>${formatText(snippet)}</p>
 ${judging.brief&&long?action('expand',short?'展開全文':'收起全文','readWhole',`aria-expanded="${!short}"`):''}</div>
 ${verdictStrip(i,record)}</article>`
}
function nomination(i,t){
 const n=t.index,slot=judging.picks.indexOf(n);
 if(!t.pass)return '';
 if(slot>=0)return `<div class="slotChoices">${judgeBtn('edit:'+slot,img(i,'symbol-4')+'MVP '+(slot+1)+' 理由','nominate',active(true))}${judgeBtn('cancel:'+slot,'取消','minorKey')}</div>`;
 if(selectedCount()===2)return judgeBtn('replace:'+n,'改選為 MVP','nominate');
 return `<div class="slotChoices">${judging.picks.map((id,k)=>id===null?judgeBtn(`pick${k}:${n}`,img(i,'symbol-4')+'MVP '+(k+1),'nominate',`aria-label="選 ${formatText(t.name)} 為 MVP ${k+1}"`):'').join('')}</div>`
}
function verdictStrip(i,t){
 const n=t.index,slot=judging.picks.indexOf(n);
 return `<div class="verdict"><div class="marks" role="group" aria-label="${formatText(t.name)} 的作品判定">${judgeBtn('pass:'+n,'合格','',active(t.pass))}${judgeBtn('fail:'+n,'不合格','',active(!t.pass))}</div>
 ${t.pass?nomination(i,t):judgeBtn('fail:'+n,'重選原因','minorKey')}</div>
 ${!t.pass?`<div class="failText">不合格原因 · ${formatText(t.reason)}</div>`:slot>=0?paperField('comment',n,'MVP '+(slot+1)+' 推薦理由',t.comment,'哪一段最打動你？',2):''}`
}
function sourceLine(){
 return `<div class="topicLead"><span lang="en">${formatText(weekFeed.title)}</span><a href="${reviewSourceUrl()}" target="_blank" rel="noopener noreferrer">原作品頁</a></div>`
}
function reviewSongs(i){
 const total=tracks.length,opened=tracks.filter(t=>t.seen).length,failed=rejected().length;
 const rows=tracks.filter(t=>[true,!t.seen,judging.picks.includes(t.index),!t.pass][judging.filter]);
 const empty=['','每首作品的連結都開過了。','還沒選 MVP，可以從合格作品中選 0–2 位。','目前全部合格。'][judging.filter];
 return `${previewNotes(i)}${sourceLine()}
 <div class="reviewTools"><div role="group" aria-label="篩選作品">${['全部','未開啟','MVP','不合格'].map((text,k)=>judgeBtn('filter:'+k,text,'',active(judging.filter===k))).join('')}</div>
 ${judgeBtn('brief',judging.brief?'全部展開':'精簡心得','compactNotes',active(judging.brief))}
 <span class="readStatus">已開啟 <b class="openCount">${opened}</b> / ${total}　合格 ${total-failed}　不合格 ${failed}　MVP ${selectedCount()} / 2</span></div>
 <div class="reviewList">${rows.map(t=>ballotRow(i,t)).join('')||`<div class="emptyTracks"><p>${empty}</p>${judgeBtn('filter:0','看全部作品')}</div>`}</div>
 <div class="juryActions">${changeBtn('save','儲存草稿')}${changeBtn('notes','我的評選','lead')}</div>`
}
function slotEditor(i,k){
 const n=judging.picks[k],t=tracks[n];
 const head=`<div class="partTitle">${img(i,'symbol-4')}<h4>MVP ${k+1}</h4>${t?`<strong>${formatText(t.name)}</strong>`:''}</div>`;
 return `<section class="juryCard awardNote" data-slot="${k}">${head}
 ${t?`<div class="chosenSong"><b>${formatText(t.song)}</b><a href="${formatText(t.link)}" data-work="${n}" target="_blank" rel="noopener noreferrer">聽作品</a></div>
 ${paperField('comment',n,'推薦理由',t.comment,'寫給 '+formatText(t.name)+' 的話')}
 <div class="slotActions">${changeBtn('choose:'+k,'改選')}${changeBtn('move:'+k,judging.picks[1-k]===null?'移至 MVP '+(2-k):'交換位置')}${changeBtn('cancel:'+k,'取消 MVP '+(k+1),'warn')}</div>`:
 `<p>從缺</p>${changeBtn('choose:'+k,'選擇 MVP '+(k+1),'touched')}`}</section>`
}
function decisionList(data,edit){
 const fails=data.rows.filter(([,reason])=>reason),total=data.rows.length;
 return `<section class="juryCard checkList"><div class="partTitle"><h4>作品判定</h4>${edit?changeBtn('decisions','修改判定'):''}</div>
 <p>合格 ${total-fails.length} 首　不合格 ${fails.length} 首</p>
 ${fails.length?`<ul>${fails.map(([key,reason])=>`<li><b>${formatText(tracks.find(t=>keyOf(t)===key).name)}</b><span>${formatText(reason)}</span></li>`).join('')}</ul><p class="juryHint">不合格原因只供核對，公告不會顯示。</p>`:''}
 <details><summary>查看全部 ${total} 首判定</summary>
 <ul>${tracks.map(t=>{
 const row=data.rows.find(r=>r[0]===keyOf(t));
 return `<li><b>${formatText(t.name)}</b><span>${formatText(t.song)}</span>${edit?judgeBtn('jump:'+t.index,row[1]?'不合格':'合格','minorKey'):`<small>${row[1]?'不合格':'合格'}</small>`}</li>`
 }).join('')}</ul></details></section>`
}
function trialTools(){
 const stored=judging.stored?'網頁和 LINE 模擬共用這個分頁的草稿，不影響正式評選。':'瀏覽器未提供暫存，重新整理會清除試選。';
 if(isReceipt())return '<div class="trialHelp"><small>'+stored+'</small>'+handoffButton()+judgeBtn('reset','重設試用','minorKey')+'</div>';
 return `<div class="trialHelp"><small>${stored}</small><div>${handoffButton()}${judging.saved&&!sameDraft(collectTrial(),judging.saved)?judgeBtn('restore','還原草稿','minorKey'):''}
 ${judgeBtn('reset','重設試用','minorKey')}</div></div>`
}
function notesScreen(i){
 return `<div class="judgeEditor"><p class="juryIntro">最多選兩位 MVP，也可從缺。推薦理由和感言都選填。</p>
 <div class="slotPair">${slotEditor(i,0)}${slotEditor(i,1)}</div>
 <section class="juryCard speechCard"><div class="partTitle">${img(i,'symbol-14')}<h4>評審感言</h4>${judgeBtn('erase','清空感言','minorKey')}</div>
 ${paperField('speech',-1,'遺珠與回應',judging.speech,'寫下整週感想，或留幾句話給其他作品和社員。',5)}
 <p class="juryHint">正式評選時，這段會和得主名單一起公告，提到名字不會自動標註。</p></section>
 ${decisionList(collectTrial(),true)}
 <details class="bulkNote"><summary>整段貼上評語</summary><p class="juryHint">每段用 MVP1 或 MVP2 加上公開英文名開頭，下一行寫理由。「遺珠」另起一行。</p>
 <textarea rows="6" aria-label="整段評語" data-batch placeholder="MVP1 ${formatText(tracks[0].name)}&#10;推薦理由&#10;&#10;遺珠&#10;感言與回應">${formatText(judging.paste||'')}</textarea>
 ${changeBtn('paste','檢查貼上內容')}</details>
 <div class="juryActions">${changeBtn('back','回作品')}${changeBtn('save','儲存草稿')}${changeBtn('check','送出前確認','lead')}</div></div>`
}
function summaryText(txt,empty){
 return `<p class="readBack">${formatText(txt.trim()||empty)}</p>`
}
function jurySummary(i,data,mode){
 const visible=mode==='post',check=mode==='check';
 const collides=check&&duplicateText(data);
 const tiles=data.slots.map((key,k)=>{
 const t=tracks.find(t=>keyOf(t)===key);
 if(visible&&!t)return '';
 return `<div class="juryCard finalSlot"><div class="partTitle">${img(i,'symbol-4')}<h4>MVP ${k+1}</h4>${check?judgeBtn('edit:'+k,'修改','minorKey'):''}</div>
 ${t?`<b>${formatText(t.name)}</b><p>${formatText(t.song)}${t.artist?' · '+formatText(t.artist):''}</p>${summaryText(data.rows.find(r=>r[0]===key)[2],visible?'':'未填推薦理由')}`:'<p>從缺</p>'}</div>`
 }).join('');
 return `<div class="summaryBlock">
 ${visible?`${img(i,'news-3','主題週 MVP','juryBanner')}<div class="weekIntro">${formatText(weekFeed.label)}　${formatText(weekFeed.title)}</div>`:''}
 ${tiles?`<div class="slotPair">${tiles}</div>`:'<div class="juryCard"><h4>這週 MVP 從缺</h4></div>'}
 ${visible&&!data.speech.trim()?'':`<div class="juryCard recapSpeech"><div class="partTitle">${img(i,'symbol-14')}<h4>評審感言・遺珠與回應</h4>${check?judgeBtn('speech','修改','minorKey'):''}</div>
 ${summaryText(data.speech,'未填感言')}
 ${collides?`<aside class="repeatNotice">感言和推薦理由有重複。${changeBtn('erase','清空感言')}</aside>`:''}</div>`}
 ${visible?'':decisionList(data,check)}
 </div>`
}
function reviewScreen(i){
 if(weekFeed.phase!=='ready')return loadingWeek();
 const stage=judging.step,done=isReceipt(),rev=!!judging.confirmed;
 let content;
 if(stage==='listen')content=reviewSongs(i);
 else if(stage==='notes')content=notesScreen(i);
 else if(stage==='check')content=`<p class="juryIntro">${rev?'再次確認後，才會取代上次的試選結果。':'請核對人選、推薦理由、感言與作品判定。'}</p>
 ${jurySummary(i,judging.saved,'check')}<div class="juryActions">${changeBtn('notes','回去修改')}${changeBtn('submit',rev?'確認修改':'確定送出','lead')}</div>`;
 else{
 const pending=!sameDraft(collectTrial(),judging.confirmed);
 content=`<div class="receipt">
 ${stage==='done'?`<div class="finalMedal">${img(i,'symbol-4')}<div><h4>✓ ${formatText(weekFeed.label.split(' · ').pop())}｜評選已完成</h4><p>可先看公告，或回去調整試選。</p></div></div>`:''}
 <div class="resultNav">${judgeBtn('result','評選結果','juryBtn',active(stage==='result'))}${judgeBtn('post','公告預覽','juryBtn',active(stage==='post'))}</div>
 ${pending?'<p class="juryIntro">這是上一次確認的結果，修改稿還沒送出。</p>':''}
 ${stage==='done'?`<div class="shortResult">${judging.confirmed.slots.map((key,k)=>`<b>MVP ${k+1}　${key?formatText(tracks.find(t=>keyOf(t)===key).name):'從缺'}</b>`).join('')}</div>`:jurySummary(i,judging.confirmed,stage)}
 <div class="juryActions">${stage!=='done'?changeBtn('done','回完成頁'):''}${changeBtn('revise',pending?'繼續修改':'修改評選','lead')}</div>
 </div>`
 }
 return `<div class="reviewPane" data-stage="${stage}">
 ${seasonHero(i)}${stepStrip()}${rev&&!done?`<div class="revisionBar">上次結果已保留，修改後請再確認。${judgeBtn('original','看原結果','minorKey')}${!sameDraft(collectTrial(),judging.confirmed)?judgeBtn('abandon','放棄修改','minorKey'):''}</div>`:''}
 ${content}${stage!=='check'?trialTools():''}
 </div>`
}

const chatTrial={active:false,page:'',step:0,serial:0,edit:null,focusSlot:-1,action:null,waiting:null,
 week:{song:'',artist:'',submission:'',note:'',future:'',futureArtist:''}};
const lineBtn=(code,txt,cls='',args='')=>press('line:'+code,txt,'relayBtn '+cls,args);
const lineInk=txt=>formatText(String(txt||''));
const lineMain=(cmd,txt)=>lineBtn(cmd,txt,'mainAct');
const mini=(txt,len=38)=>{const v=Array.from(String(txt||''));return lineInk(v.length>len?v.slice(0,len).join('')+'…':txt)};
const lineActs=(...buttons)=>`<div class="relayActs">${buttons.filter(Boolean).join('')}</div>`;
const relayTitle=(i,icon,title,tag='W6 · 評審試用')=>`<div class="relayHead"><div><small>${tag}</small><strong>${title}</strong></div>${img(i,'symbol-'+icon,'','relayArt')}</div>`;
const lineBubble=(head,body,foot='',role='')=>`<section class="relaySheet ${role}">${head}<div class="relayBody">${body}</div>${foot}</section>`;
const linePair=(name,txt,accent='')=>`<div class="relayPair ${accent}"><b>${name}</b><span>${txt}</span></div>`;
const message=(txt,cls='')=>`<p class="relayCopy ${cls}">${lineInk(txt)}</p>`;
const lineStatus=()=>judging.confirmed?(sameDraft(collectTrial(),judging.confirmed)?'評選已送出':'修改稿待確認'):judging.saved?'草稿已儲存':'尚未評選';
const shortSpeech=()=>mini(judging.speech)||'未填（選填）';
function relayNames(k){
 const n=judging.picks[k];return n===null?'從缺':lineInk(tracks[n].name)
}
function lineOverview(i){
 const field=(cmd,label,value,action,empty=false)=>lineBtn(cmd,`<span><b>${label}</b><small>${value}</small></span><em>${action}</em>`,'relayField'+(empty?' isEmpty':''));
 const list=judging.picks.map((n,k)=>{
 const selected=n!==null,comment=selected?tracks[n].comment:'';
 return field('slot:'+k,'MVP '+(k+1),selected?relayNames(k):'尚未選擇',selected?'改選':'選人',!selected)+
 (selected?field('reason:'+k,'推薦理由 '+(k+1),mini(comment)||'未填（選填）',comment?'修改':'補寫',!comment):'')
 }).join('');
 const fails=rejected();
 const tip=chatTrial.origin==='web'?'已讀取網頁草稿，可接著評選。':weekFeed.label+' · '+lineStatus();
 return lineBubble(relayTitle(i,15,'我的評選','W6 · '+lineStatus()),message(tip,'welcomeLine')+`<div class="relayFields">${list}
 ${field('note','遺珠與回應',shortSpeech(),judging.speech?'修改':'補寫',!judging.speech)}
 ${field('verdicts','作品判定',fails.length?'不合格 · '+fails.map(t=>lineInk(t.name)).join('、'):'全部合格','修改')}</div>`,
 lineActs(lineMain('check','送出前確認'),lineBtn('web','開啟網頁評審'),judging.confirmed&&lineBtn('result','已送出版本')),'progressCard')
}
function railUnit(i,title,cards,id){
 const count=cards.length;
 if(!count)return '';
 const rowKey=chatTrial.serial+'-'+id;
 return `<div class="relayRow" data-row="${rowKey}"><div class="rowHead"><b>${title}</b>${count>1?`<div class="pageSelect" role="group" aria-label="${title}卡片">${cards.map((c,k)=>lineBtn('slide:'+k,String(k+1),'railPage',active(!k)+` aria-label="顯示第 ${k+1} 張"`)).join('')}</div>`:''}</div>
 <div class="swipeDeck" tabindex="0" role="region" aria-label="${title}">${cards.map((c,k)=>`<div class="slideSlot" data-key="${c.key}" role="group" aria-label="第 ${k+1} 張，共 ${count} 張">${c.body(k,count)}</div>`).join('')}</div></div>`
}
function taskCards(i){
 const W=chatTrial.week;
 const chosen=!!W.song,submitted=!!W.submission,written=!!W.note,prepared=!!W.future;
 const song=chosen?W.song+' · '+W.artist:'尚未選曲';
 const levels=flags=>`<div class="stepMeter">${['選曲','交歌','心得'].map((name,n)=>`<span class="${flags[n]?'checked':''}">${flags[n]?'✓':'○'} ${name}</span>`).join('')}</div>`;
 const make=(key,done,when,order,icon,title,caption,body,button,cmd,tag='W7')=>({key,priority:key==='overview'?-10:done?30:10,when,order,body:(k,count)=>lineBubble(
 relayTitle(i,icon,title,tag+' ／ '+(k+1)+' · '+count),
 `<div class="taskTag">${caption}</div>`+body,lineActs(lineMain(cmd,button)),'weeklyTask '+key)});
 const row=[
 make('overview',false,0,0,15,'本週任務總覽','本週進度',levels([chosen,submitted,written])+linePair('其他任務','W6 專任評審')+'<div class="taskTag">下週準備</div>'+levels([prepared,false,false]),'查看詳細進度','details'),
 make('pick',chosen,1,3,1,'本週選曲紀錄','本週主題',message('A song of missing home country or childhood.')+linePair('選曲',chosen?'已選曲':'待選曲')+linePair('選曲期限','週一 23:59')+(chosen?message(song,'songTicket'):''),chosen?'查看或換歌':'選曲','weekly:song'),
 make('submit',submitted,7,4,2,'交歌','目前作品',message(chosen?W.song+' · '+W.artist:'尚未選曲')+linePair('交歌',submitted?'已交歌':chosen?'待交歌':'先完成選曲')+linePair('交歌期限','週日 23:59'),submitted?'查看或改歌':chosen?'交歌':'先選曲',chosen?'weekly:submission':'weekly:song'),
 make('reflection',written,7,6,3,'心得','填寫說明',message('分享練唱心得，或寫下有感的歌詞。')+linePair('心得',written?'已填寫':chosen?'待填寫':'選曲後可填寫')+linePair('期限','週日 23:59'),written?'查看或修改':chosen?'寫心得':'先選曲',chosen?'weekly:note':'weekly:song'),
 make('next_pick',prepared,8,8,16,'下週選曲','下週主題',message('適合學習型活動的背景音樂')+linePair('選曲',prepared?'已選曲':'尚未選曲')+linePair('期限','下週一 23:59')+(prepared?message(W.future,'songTicket'):''),prepared?'查看或換歌':'預先選曲','weekly:future','W8')
 ];
 row.sort((a,b)=>a.priority-b.priority||a.when-b.when||a.order-b.order);
 const result=judging.confirmed;
 const special=[{key:'judge_mvp',body:()=>{
 const fields=result?result.slots.map((key,k)=>linePair('MVP '+(k+1),!key?'從缺':result.rows.find(r=>r[0]===key)[2]?'已選 · 理由已填':'已選 · 理由未填')).join('')+linePair('遺珠與回應',result.speech?'已填':'未填'):
 linePair('MVP',selectedCount()+' / 2')+linePair('評審期限','週日 23:59');
 return lineBubble(relayTitle(i,4,'專任評審選 MVP','W6 ／ 1 · 1'),
 message(weekFeed.title||'A song gives you when you are tired.')+linePair('狀態',weekFeed.phase==='ready'?lineStatus():'開啟評選查看','verdictLine')+fields,
 lineActs(lineMain('hub',result?'查看／修改評選':'查看 W6 評選')),'specialTask')
 }}];
 return railUnit(i,'每週任務',row,'weekly')+railUnit(i,'特殊任務',special,'special')
}
function lineWork(t){
 return `<a data-work="${t.index}" class="relayBtn mainAct workLink" href="${lineInk(t.link)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${reviewGlyph('link')}聽作品 <small>${t.platform}</small></a>`
}
function candidateDeck(i){
 const eligible=tracks.filter(t=>t.pass),k=chatTrial.focusSlot;
 const top=lineBubble(relayTitle(i,4,k<0?'選 MVP':'選 MVP '+(k+1),'W6 · 合格 '+eligible.length+' 首'),
 judging.picks.map((id,a)=>linePair('MVP '+(a+1),relayNames(a))).join('')+message('可以選 0–2 位。左右滑動查看作品。'),
 lineActs(...judging.picks.map((id,a)=>id===null?'':lineBtn('cancel:'+a,'取消 MVP '+(a+1))),lineBtn('hub','我的評選')));
 const cards=eligible.map(t=>({key:'track-'+t.index,body:(j,total)=>{
 const slot=judging.picks.indexOf(t.index);
 const long=Array.from(t.note).length>120||t.note.split('\n').length>5;
 const excerpt=long?Array.from(t.note.split('\n').slice(0,5).join('\n')).slice(0,120).join('')+'…':t.note;
 let opts=slot>=0?[lineBtn('reason:'+slot,'編輯推薦理由')]:judging.picks.map((id,a)=>id===null?lineBtn(`select${a}:`+t.index,'選為 MVP '+(a+1)):'');
 if(k>=0&&judging.picks[k]!==null&&slot!==k)opts.push(lineBtn('select'+k+':'+t.index,'改選為 MVP '+(k+1)));
 if(slot===k&&slot>=0)opts.push(lineBtn('cancel:'+k,'取消 MVP '+(k+1)));
 return lineBubble(relayTitle(i,slot>=0?4:1,lineInk(t.name),`W6 ／ ${j+1} · ${total}${slot>=0?' ／ MVP '+(slot+1):''}`),
 `<b class="workSong">${lineInk(t.song)}</b><small class="workArtist">${lineInk(t.artist)}</small>`+message(excerpt,'reviewExcerpt'),
 lineActs(lineWork(t),long&&lineBtn('read:'+t.index,'看完整心得'),...opts),'candidateCell')
 }}));
 const summary={key:'summary',body:()=>lineBubble(relayTitle(i,4,'評選摘要'),judging.picks.map((id,a)=>linePair('MVP '+(a+1),relayNames(a))).join('')+linePair('遺珠與回應',shortSpeech()),lineActs(
 ...judging.picks.map((id,a)=>id===null?lineBtn('slot:'+a,'選 MVP '+(a+1)):lineBtn('cancel:'+a,'取消 MVP '+(a+1))),lineBtn('note','遺珠與回應'),lineMain('check','送出前確認')),'specialTask')};
 if(!eligible.length)return top+summary.body();
 cards.push(summary);
 const parts=cards.length<=6?1:cards.length<=12?2:Math.ceil(cards.length/12);
 const size=Math.ceil(cards.length/parts);
 return top+Array.from({length:parts},(_,r)=>railUnit(i,parts===1?'候選作品':'候選作品 '+(r+1)+' / '+parts,cards.slice(size*r,size*(r+1)),'list'+r)).join('')
}

function dutyDeck(i){
 const cards=[
 ['overview',15,'輪值狀態',lineStatus()+'。最後一張可開啟網頁評審。','查看輪值總覽','dutyInfo'],
 ['works',6,'評審週作品',tracks.length+' 首作品都有心得，可以逐首查看。','查看 W6 作品','works'],
 ['mvp',4,'專任評審選 MVP','可從合格作品選 0–2 位。已選 '+selectedCount()+' 位。','專任評審選 MVP','deck'],
 ['verdict',0,'作品不合格','預設合格，需要時才標記原因。','需要時回報','verdicts'],
 ['check',3,'完成評選','確認人選、判定、推薦理由和遺珠。','送出前確認','check'],
 ['web',16,'網頁評審','回到網頁，在同一頁比較作品與心得。','開啟網頁評審','web']
 ];
 if(judging.confirmed)cards.push(['result',13,'評選結果','查看前一次確認的內容。','查看完整評選結果','result']);
 return railUnit(i,'我輪值',cards.map(([key,icon,title,desc,label,cmd])=>({key,body:(k,count)=>lineBubble(
 relayTitle(i,icon,title,`W6 ／ ${k+1} · ${count}`),message(desc)+linePair('評審期限','週日 23:59'),lineActs(lineMain(cmd,label)),'weeklyTask dutyCard')})),'duty')
}
function dutyWorks(i){
 return lineBubble(relayTitle(i,6,'評審週作品'),`<div class="relayFields">${tracks.map(t=>lineBtn('view:'+t.index,`<span><b>${lineInk(t.name)}</b><small>${lineInk(t.song)}</small></span><em>欣賞</em>`,'relayField')).join('')}</div>`,lineActs(lineBtn('duty','我輪值'),lineMain('deck','選 MVP')))
}

function lineFinal(i,mode){
 const check=mode==='check',post=mode==='post',data=check?judging.saved:judging.confirmed;
 if(!data)return lineOverview(i);
 const notes=data.slots.map((key,k)=>{
 if(!key)return post?'':linePair('MVP '+(k+1),'從缺');
 const t=tracks.find(t=>keyOf(t)===key);
 return `<section class="answerGroup"><small>MVP ${k+1}</small><b>${lineInk(t.name)}</b>${message(t.song)}${message(data.rows.find(row=>row[0]===key)[2]||(post?'':'未填推薦理由'),'why')}</section>`
 }).join('');
 const fails=data.rows.filter(r=>r[1]);
 const verdict=post?'':linePair('不合格',fails.length?fails.map(([key,r])=>lineInk(tracks.find(t=>keyOf(t)===key).name)+' · '+lineInk(r)).join('<br>'):'沒有');
 const copy=post&&!data.speech?'':`<div class="answerGroup"><b>遺珠與回應</b>${message(data.speech||'未填感言')}</div>`;
 const repeat=check&&duplicateText(data);
 return lineBubble(post?img(i,'news-3','主題週 MVP','relayPoster'):relayTitle(i,check?0:4,check?'送出前確認':'評選結果'),
 (post?message(weekFeed.label+'　'+weekFeed.title):'')+(notes||message('這週 MVP 從缺'))+verdict+copy+
 (repeat?message('感言與推薦理由有重複，可清空感言。','relayCaution'):''),
 check?lineActs(repeat&&lineBtn('erase','清空感言'),lineBtn('note','遺珠與回應'),lineBtn('hub','回去修改'),lineMain('confirm',judging.confirmed?'確認修改':'確定送出')):
 lineActs(lineBtn(post?'result':'post',post?'評選結果':'公告預覽'),lineMain('hub','修改評選')),'receiptCell')
}
function lineBody(i,page,n){
 const t=tracks[n],B=chatTrial,W=B.week;
 const box=(icon,title,body,foot,role='')=>lineBubble(relayTitle(i,icon,title),body,lineActs(...foot),role);
 if(page==='loading')return box(15,'讀取試用作品',message('正在讀取 W6 作品與心得…'),[]);
 if(page==='error')return box(15,'目前讀不到作品',message('讀取暫時中斷，已儲存的草稿仍會保留。'),[lineMain('retry','重新讀取')]);
 if(page==='duty')return dutyDeck(i);
 if(page==='dutyInfo')return box(15,'輪值詳情',message(weekFeed.label+'　'+weekFeed.title)+linePair('評選狀態',lineStatus())+linePair('合格',(tracks.length-rejected().length)+' 首')+linePair('不合格',rejected().length+' 首'),[lineBtn('duty','我輪值'),lineMain('hub','我的評選')]);
 if(page==='works')return dutyWorks(i);
 if(page==='view')return box(1,lineInk(t.name),'<b class="workSong">'+lineInk(t.song)+'</b>'+message(t.note),[lineWork(t),lineBtn('works','評審週作品')]);
 if(page==='tasks')return taskCards(i);
 if(page==='details')return lineBubble(relayTitle(i,0,'任務詳情','W7 · 每週任務範例'),linePair('選曲',mini(W.song)||'未選曲')+linePair('交歌',W.submission?'已交歌':'未交歌')+linePair('心得',W.note?'已填寫':'未填寫')+linePair('W6 評審',lineStatus()),lineActs(lineBtn('tasks','回任務'),lineMain('hub','我的評選')));
 if(page==='weekly'){
 const e=B.edit;
 return lineBubble(relayTitle(i,e.icon,e.title,e.week+' · 每週任務範例'),message(e.prompt)+message('僅在這段模擬對話中保留。','finePrint'),lineActs(lineBtn('tasks','先不填')))
 }
 if(page==='deck')return candidateDeck(i);
 if(page==='read')return box(1,lineInk(t.name),`<b class="workSong">${lineInk(t.song)}</b>`+message(t.note),[lineWork(t),lineBtn('backDeck','回選 MVP')]);
 if(page==='reason'||page==='note'){
 const reason=page==='reason',key=reason?'MVP '+(n+1)+' 推薦理由':'遺珠與回應';
 const val=reason?tracks[judging.picks[n]].comment:judging.speech;
 return box(reason?4:14,key,
 (reason?linePair('推薦對象',relayNames(n)):message('寫下整週感言，或給其他社員的話。正式公告不會自動標註人名。'))+
 (val?message(val,'priorText'):'')+message('在下方輸入，按「傳送」儲存。','finePrint'),
 [lineBtn('skip',val?'保留原文':'先略過'),val&&lineBtn(reason?'clearReason':'erase',reason?'清空理由':'清空感言')])
 }
 if(page==='change'||page==='cancel'||page==='move'||page==='erase'||page==='clearReason'||page==='pass'){
 const c=B.action;
 return box(0,c.title,message(c.info),[lineBtn(c.back,'保留原選擇'),lineMain('accept',c.label)])
 }
 if(page==='verdicts'){
 const rows=tracks.map(x=>lineBtn('verdict:'+x.index,`<span><b>${lineInk(x.name)}</b><small>${mini(x.song,38)}</small></span><em>${x.pass?'合格':'不合格'}</em>`,'relayField'+(x.pass?'':' rejected'))).join('');
 return box(0,'作品判定',message('選擇作品可修改判定。')+`<div class="relayFields">${rows}</div>`,[lineMain('hub','我的評選')])
 }
 if(page==='verdict'){
 const k=judging.picks.indexOf(n);
 return box(0,lineInk(t.name),message(t.song)+linePair('判定',t.pass?'合格':lineInk(t.reason))+
 (k>=0?message('選擇不合格原因後，會移除 MVP '+(k+1)+' 和推薦理由。','relayCaution'):''),
 [...causes.map(([label,desc],a)=>lineBtn(`fail${a}:`+n,`<b>${label}</b><small>${desc}</small>`,'causeKey')),
 !t.pass&&lineBtn('pass:'+n,'改回合格'),lineBtn('verdicts','保留原判定')])
 }
 if(page==='done')return box(4,'評選已完成',message('試選結果已保留，不會發到群組。')+linePair('MVP 1',relayNames(0))+linePair('MVP 2',relayNames(1)),
 [lineBtn('post','公告預覽'),lineBtn('result','評選結果'),lineMain('hub','修改評選')],'specialTask');
 if(['post','result','check'].includes(page))return lineFinal(i,page);
 return lineOverview(i)
}
function relayTurn(i,entry){
 const current=entry===S.thread.at(-1)&&chatTrial.active&&entry.serial===chatTrial.serial;
 return `<div class="exchange relayExchange ${current?'liveTurn':'pastTurn'}">
 ${entry.text?`<div class="sentLine"><small>已讀<br>${entry.time}</small><span>${lineInk(entry.text)}</span></div>`:''}
 <div class="fromHelper">${helperFace(i)}<div class="chatCard relayCard ${themes[i].key}" data-serial="${entry.serial}">
 ${current?entry.markup[i]:`<div class="priorTurn">${lineInk(entry.label)}</div>`}
 </div><time>${entry.time}</time></div></div>`
}
function relayNav(i){
 const edit=chatTrial.edit;
 if(edit)return `<form class="relayComposer">
 ${lineBtn('stop','返回','leaveText')}
 <textarea aria-label="${edit.title}" rows="2" placeholder="${edit.title}" autocomplete="off">${lineInk(edit.text)}</textarea>
 <button class="sendThought" data-do="line:send" type="submit">傳送</button></form>`;
 return `<div class="relayNav">${lineBtn('menu',chatIcon('grid'),'openMenu','aria-label="展開圖文選單"')}${lineBtn('tasks','任務')}${lineBtn('duty','我輪值')}${lineBtn('hub','我的評選')}${lineBtn('web','回網頁評審','mainAct')}</div>`
}
function showLine(page,n=-1,text='',extra=''){
 const B=chatTrial;
 B.page=page;B.step=n;B.active=true;B.serial++;
 S.view=0;S.mode='fold';S.page=0;S.picked=false;
 if(!['note','reason','weekly'].includes(page))B.edit=null;
 const label=({duty:'我輪值',works:'評審週作品',view:'完整心得',hub:'我的評選',deck:'候選作品',tasks:'我的任務',note:'遺珠與回應',reason:'推薦理由',check:'送出前確認',done:'評選已完成',post:'公告預覽',result:'評選結果',verdicts:'作品判定',read:'完整心得',weekly:'每週任務範例',details:'任務詳情'})[page]||'評審操作';
 const markup=themes.map((_,i)=>lineBody(i,page,n));
 const old=S.thread.at(-1);if(old?.relay){old.markup=null;if(old.label==='讀取中')S.thread.pop()}
 sendTurn({relay:true,serial:B.serial,text,markup,label:page==='loading'?'讀取中':label});
 B.origin='';render();$('announcer').textContent=label;
 if(extra)flash(extra);
 if(B.edit){
 const el=document.querySelector(`[data-theme="${S.theme}"] .relayComposer textarea`);
 if(el){el.focus({preventScroll:true});el.setSelectionRange(el.value.length,el.value.length)}
 }
}

function trialAddress(hash){
 try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
}
function exitChatTrial(){
 chatTrial.active=false;chatTrial.edit=null;chatTrial.action=null;chatTrial.waiting=null;S.mode='menu';
 if(location.hash==='#line')trialAddress('')
}
function needToSave(){
 return judging.saved?!sameDraft(collectTrial(),judging.saved):!!(judging.speech||selectedCount()||rejected().length)
}
function relayLabel(){
 if(needToSave())return '存草稿回 LINE';
 return judging.saved?'回 LINE 繼續':'到 LINE 試評'
}
function handoffButton(cls=''){
 return lineBtn('continue',relayLabel(),'relayDoor '+cls)
}
function beginRelay(where,side,fromWeb=false){
 const B=chatTrial;
 S.theme=side;judging.active=side;
 if(fromWeb&&needToSave())saveTrial();
 if(!fromWeb&&weekFeed.phase==='ready'&&needToSave()){
 askJury('評語還沒儲存','<p>要把網頁的變更一起帶到 LINE 模擬嗎？</p>',[
 ['儲存並接續',()=>beginRelay(where,side,true),'confirmChoice']
 ],'返回');return
 }
 if(judging.saved)useTrial(judging.saved);
 B.origin=fromWeb&&judging.saved?'web':'';B.waiting=null;B.focusSlot=-1;
 trialAddress('#line');
 if(weekFeed.phase!=='ready'){
 B.waiting=where;
 if(weekFeed.phase==='error')weekFeed.phase='idle';
 showLine('loading');requestWeek()
 }else{
 const read=where==='resume'?(judging.confirmed&&sameDraft(collectTrial(),judging.confirmed)?'done':'hub'):where;
 showLine(read,-1,read==='duty'?'我輪值':read==='tasks'?'任務':read==='deck'?'專任評審選 MVP':read==='done'?'查看評選結果':'我的評選')
 }
 window.scrollTo(0,0)
}
function finishRelayLoad(){
 const B=chatTrial;
 if(!B.active||!B.waiting||S.view!==0)return;
 if(weekFeed.phase==='error'){showLine('error');return}
 if(weekFeed.phase==='ready')beginRelay(B.waiting,S.theme)
}
function backToWeb(side){
 const B=chatTrial;
 if(B.edit)return;
 if(judging.saved)useTrial(judging.saved);
 const saved=!!judging.saved,done=judging.confirmed&&sameDraft(judging.confirmed,collectTrial());
 if(B.active)exitChatTrial();
 trialAddress('#review');
 Object.assign(S,{view:3,site:4,theme:side,search:''});
 Object.assign(judging,{active:side,step:done?'done':saved?'notes':'listen',filter:0,returnTrack:null,anchor:null});
 render();window.scrollTo(0,0);
 if(saved)flash(done?'已帶回試選結果':'已讀取小幫手的草稿')
}
function lineEdit(page,n){
 const B=chatTrial,reason=page==='reason',t=tracks[judging.picks[n]];
 if(reason&&!t)return;
 B.edit={page,n,title:reason?'MVP '+(n+1)+' 推薦理由':'遺珠與回應',text:reason?t.comment:judging.speech};
 showLine(page,n,B.edit.title)
}
function startWeekly(key,text){
 const W=chatTrial.week;
 const data={
 song:[1,'選曲','請輸入 W7 的歌名，下一步填歌手。'],
 artist:[2,'填寫歌手','這首歌的原唱是誰？'],
 submission:[2,'交歌','請輸入作品連結，這裡只試填，不開啟連結。'],
 note:[3,'寫心得','寫下練唱心得，或最喜歡的一句歌詞。'],
 future:[16,'預先選曲','請輸入 W8 的歌名，下一步填歌手。'],
 futureArtist:[2,'填寫歌手','這首歌的原唱是誰？']
 }[key];
 if(!data)return;
 const [icon,title,prompt]=data;
 chatTrial.edit={page:'weekly',field:key,week:key.startsWith('future')?'W8':'W7',icon,title,prompt,text:W[key]||''};
 showLine('weekly',-1,text||title)
}
function sendResponse(form){
 const B=chatTrial,e=B.edit;
 if(!e||!form.isConnected)return;
 const input=form.querySelector('textarea'),value=input.value.trim();
 if(!value){input.setCustomValidity('請輸入內容，或按返回。');input.reportValidity();return}
 S.theme=Number(form.closest('[data-theme]').dataset.theme);
 if(e.page==='weekly'){
 if(e.field==='song'||e.field==='future'){
 B.newSong=value;startWeekly(e.field==='song'?'artist':'futureArtist',value);return
 }
 if(e.field==='artist'||e.field==='futureArtist'){
 const song=e.field==='artist'?'song':'future';
 if(song==='song'&&B.week.song!==B.newSong){B.week.note='';B.week.submission=''}
 B.week[song]=B.newSong;B.newSong=''
 }
 B.week[e.field]=value;showLine('tasks',-1,value,'已更新模擬任務');return
 }
 if(e.page==='reason')tracks[judging.picks[e.n]].comment=value;
 else judging.speech=value;
 saveTrial();showLine('hub',-1,value,'已存入試用草稿')
}
function askLine(page,title,info,label,back,change){
 chatTrial.action={page,title,info,label,back,change,draft:collectTrial()};
 showLine(page,-1,title)
}
function selectOnLine(k,n){
 const B=chatTrial,t=tracks[n],old=judging.picks[k],other=judging.picks.indexOf(n);
 if(!t?.pass)return;
 if(old===n){lineEdit('reason',k);return}
 const set=()=>{
 if(old!==null)tracks[old].comment='';
 if(other>=0)judging.picks[other]=null;
 judging.picks[k]=n;saveTrial();lineEdit('reason',k)
 };
 if(old===null&&other<0){set();return}
 const info=(other>=0?'原先的 MVP '+(other+1)+' 將留空。':'')+(old===null?'':'會移除 '+tracks[old].name+' 的人選和理由。');
 askLine('change','確認改選 MVP '+(k+1),'改選 '+t.name+' 為 MVP '+(k+1)+'。'+info,'確定改選','hub',set)
}
function lineCommand(a,b,button,side){
 const n=Number(b),B=chatTrial,t=tracks[n];
 if(a==='slide'){
 const row=button.closest('.relayRow'),deck=row.querySelector('.swipeDeck');
 deck.scrollLeft=deck.children[n].offsetLeft;updatePageIndex(deck);return
 }
 if(a==='continue'||a==='resume'||a==='enter'){beginRelay(a==='enter'?'hub':'resume',side,a==='continue');return}
 if(a==='web'){backToWeb(side);return}
 if(a==='tasks'||a==='hub'&&!B.active){beginRelay(a,side);return}
 if(!B.active||S.view!==0||!button.isConnected)return;
 S.theme=side;judging.active=side;
 if(a==='menu'){exitChatTrial();render();return}
 if(a==='retry'){beginRelay(B.waiting||'hub',side);return}
 if(a==='stop'||a==='skip'){showLine(B.edit?.page==='weekly'?'tasks':'hub',-1,a==='stop'?'返回':'先略過');return}
 if(weekFeed.phase!=='ready')return;
 if(a==='send')return;
 if(a==='hub'){showLine('hub',-1,'我的評選');return}
 if(a==='duty'||a==='dutyInfo'||a==='works'||a==='view'){showLine(a,n,({duty:'我輪值',dutyInfo:'輪值詳情',works:'評審週作品',view:'欣賞作品'})[a]);return}
 if(a==='deck'){B.focusSlot=-1;showLine('deck',-1,'選 MVP');return}
 if(a==='details'){showLine('details',-1,'任務詳情');return}
 if(a==='weekly'){startWeekly(b);return}
 if(a==='slot'||a==='backDeck'){if(a==='slot')B.focusSlot=n;showLine('deck',-1,a==='slot'?'選 MVP '+(n+1):'回選 MVP');
 if(a==='backDeck')document.querySelectorAll('.liveTurn [data-key="track-'+B.reading+'"]').forEach(slot=>{
 const deck=slot.closest('.swipeDeck'),stream=slot.closest('.chatStream');deck.scrollLeft=slot.offsetLeft;updatePageIndex(deck);
 stream.scrollTop+=deck.getBoundingClientRect().top-stream.getBoundingClientRect().top-43
 });return}
 if(a==='read'){B.reading=n;showLine('read',n,'看完整心得');return}
 if(a==='reason'||a==='note'){lineEdit(a,n);return}
 if(a==='select0'||a==='select1'){selectOnLine(Number(a.slice(-1)),n);return}
 if(a==='cancel'){
 const id=judging.picks[n];if(id===null)return;
 askLine('cancel','取消 MVP '+(n+1),'取消 '+tracks[id].name+' 和這一位的推薦理由，另一位不變。','確定取消','hub',()=>{
 tracks[id].comment='';judging.picks[n]=null;saveTrial();showLine('hub',-1,'確定取消')
 });return
 }
 if(a==='accept'){
 const act=B.action;
 if(!act||act.page!==B.page||!sameDraft(act.draft,collectTrial())){showLine('hub',-1,'重新核對評選');return}
 B.action=null;act.change();return
 }
 if(a==='clearReason'||a==='erase'){
 const speech=a==='erase',k=B.edit?.n,check=B.page==='check';
 askLine(a,speech?'清空感言':'清空推薦理由',speech?'只清除遺珠與回應，保留兩位推薦理由。':'保留 MVP 人選，只清除這一位的推薦理由。','確認清空',check?'check':'hub',()=>{
 if(speech)judging.speech='';else tracks[judging.picks[k]].comment='';
 saveTrial();showLine(check?'check':'hub',-1,'確認清空')
 });return
 }
 if(a==='verdicts'||a==='verdict'){showLine(a,n,a==='verdict'?t.name:'作品判定');return}
 if(/^fail[012]$/.test(a)){
 const reason=causes[Number(a.slice(-1))],k=judging.picks.indexOf(n);
 const change=()=>{if(k>=0)judging.picks[k]=null;t.comment='';t.pass=false;t.reason=reason[1];saveTrial();showLine('verdicts',-1,reason[0])};
 if(k>=0)askLine('change','確定改判不合格？',t.name+' · '+reason[1]+'。確認後將移除 MVP '+(k+1)+' 和理由。','確定改判','verdicts',change);
 else change();return
 }
 if(a==='pass'){t.pass=true;t.reason='';saveTrial();showLine('verdicts',-1,'改回合格');return}
 if(a==='check'){saveTrial();showLine('check',-1,'送出前確認');return}
 if(a==='confirm'){
 if(B.page!=='check'||!sameDraft(collectTrial(),judging.saved)){showLine('hub',-1,'重新核對評選');return}
 judging.confirmed=judging.saved;judging.step='done';keepTrial();showLine('done',-1,'確定送出');return
 }
 if(a==='post'||a==='result'){showLine(a,-1,a==='post'?'公告預覽':'評選結果')}
}
function updatePageIndex(deck){
 const items=[...deck.children],k=items.reduce((best,el,j)=>Math.abs(el.offsetLeft-deck.scrollLeft)<Math.abs(items[best].offsetLeft-deck.scrollLeft)?j:best,0);
 const nav=deck.parentNode.querySelectorAll('.railPage');
 nav.forEach((item,a)=>item.setAttribute('aria-pressed',a===k?'true':'false'))
}
document.addEventListener('scroll',e=>{if(e.target?.classList?.contains('swipeDeck'))updatePageIndex(e.target)},true);

let messageTimer;
function flash(text){
 const note=$('noticeBar');note.textContent=text;note.hidden=false;
 clearTimeout(messageTimer);
 messageTimer=setTimeout(()=>{note.hidden=true},2600)
}
function updateReview(){
 for(const body of document.querySelectorAll('.siteCanvas .webBody')){
 const theme=Number(body.closest('[data-theme]').dataset.theme);
 body.innerHTML=reviewScreen(theme);
 }
 sizeSites();refreshJuryDock();
}
function linkFallback(n){
 const box=$('workview');box.className='';juryPrompt=null;
 box.innerHTML=`<div class="workHeading"><b id="workName">複製作品連結</b>${press('linkClose','回到評審')}</div>
 <div class="workPage"><p>${formatText(tracks[n].name)} · ${formatText(tracks[n].song)}</p>
 <div class="shareSample"><input readonly aria-label="作品網址"></div>
 <p class="demoOnly">已選取網址，可直接複製。</p></div>`;
 const input=box.querySelector('input');input.value=tracks[n].link;
 if(!box.open)box.showModal();
 input.focus();input.select()
}
async function copyWork(n){
 try{
 await navigator.clipboard.writeText(tracks[n].link);
 flash('已複製 '+tracks[n].name+' 的作品連結')
 }catch{linkFallback(n)}
}
function markOpened(e){
 const link=e.target.closest('a[data-work]');
 if(!link||e.defaultPrevented||(e.type==='auxclick'&&e.button!==1))return;
 const n=Number(link.dataset.work);
 if(!tracks[n]||tracks[n].seen)return;
 tracks[n].seen=true;if(judging.saved)keepTrial();
 S.theme=Number(link.closest('[data-theme]').dataset.theme);
 // Let the browser open the original URL before changing any of the list.
 setTimeout(()=>{
 if(!isWeb()||S.site!==4)return;
 if(judging.step==='listen'&&judging.filter===1){updateReview();return}
 document.querySelectorAll(`.trackRow[data-track="${n}"] .workLinks`).forEach(row=>{
 if(!row.querySelector('.openedMark'))row.insertAdjacentHTML('beforeend','<span class="openedMark">已開啟</span>')
 });
 document.querySelectorAll('.openCount').forEach(node=>node.textContent=String(tracks.filter(t=>t.seen).length));
 sizeSites()
 },0)
}

let juryPrompt=null;
function askJury(title,markup,options,help='取消'){
 const panel=$('workview');
 const data=collectTrial();
 juryPrompt={data,step:judging.step,options};
 const choices=options.map(([label,,cls],k)=>judgeBtn('option:'+k,label,'juryOption '+(cls||''))).join('');
 panel.className='trialDialog '+(judging.active?'forestPrompt':'gardenPrompt');
 panel.innerHTML=`<div class="workHeading"><b id="workName">${title}</b>${press('linkClose',help)}</div>
 <div class="workPage">${markup}<div class="juryOptions">${choices}</div></div>`;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0
}
function confirmJury(title,detail,label,act,help){
 askJury(title,`<p>${formatText(detail)}</p>`,[[label,act,'confirmChoice']],help)
}
function makeChoice(k,n){
 const a=judging.picks[k],source=judging.picks.indexOf(n),t=tracks[n];
 if(n!==null&&!t?.pass)return;
 if(a===n)return;
 const proceed=()=>{
 if(a!==null)tracks[a].comment='';
 if(source>=0&&n!==null)judging.picks[source]=null;
 judging.picks[k]=n;
 saveTrial();
 if(judging.step==='check')judging.step='notes';
 syncJury(n!==null&&judging.step==='notes'?`[data-slot="${k}"] textarea`:null);
 flash(n===null?'MVP '+(k+1)+' 已取消':'MVP '+(k+1)+' · '+t.name)
 };
 if(n===null){
 confirmJury('取消 MVP '+(k+1),'將移除 '+tracks[a].name+' 和這一位的推薦理由，另一位不變。','確定取消',proceed,'保留');return
 }
 if(a!==null||source>=0){
 const msg=(source>=0?'將 '+t.name+' 移到 MVP '+(k+1)+'，原本的位置會留空。':'將 MVP '+(k+1)+' 改為 '+t.name+'。')+
 (a!==null?'原先的 '+tracks[a].name+' 與其推薦理由會移除。':'');
 confirmJury('確認改選',msg,'確定改選',proceed);return
 }
 proceed()
}
function chooseMvp(k){
 const options=tracks.filter(t=>t.pass&&judging.picks[k]!==t.index).map(t=>[
 `<b>${formatText(t.name)}${judging.picks.includes(t.index)?' · MVP '+(2-k):''}</b><small>${formatText(t.song)}</small>`,()=>makeChoice(k,t.index),'candidate'
 ]);
 askJury('選擇 MVP '+(k+1),options.length?'<p>從合格作品中選一位。</p>':'<p>目前沒有其他合格作品。</p>',options,'返回')
}
function moveMvp(k){
 const src=judging.picks[k],dst=judging.picks[1-k];
 if(src===null)return;
 const detail=dst!==null?'交換 '+tracks[src].name+' 和 '+tracks[dst].name+' 的位置，推薦理由跟著人選移動。':
 '將 '+tracks[src].name+' 和推薦理由移至 MVP '+(2-k)+'，原本的位置會留空。';
 confirmJury('移動 MVP',detail,'確認移動',()=>{
 judging.picks.reverse();saveTrial();syncJury(`[data-slot="${1-k}"] textarea`)
 })
}
function verdictDialog(n,custom=false){
 const t=tracks[n],idx=judging.picks.indexOf(n);
 const details=`<p>${formatText(t.name)} · ${formatText(t.song)}</p>
 <p>${idx>=0?'判定後會取消這位的 MVP '+(idx+1)+' 和理由。':''}正式評選時，不合格會計 1 次請假。本次試用不計入。</p>`;
 const commit=reason=>{
 if(idx>=0){judging.picks[idx]=null;t.comment=''}
 t.pass=false;t.reason=reason;saveTrial();syncJury();flash('已記下 '+t.name+' 的不合格原因')
 };
 if(custom){
 askJury('填寫不合格原因',details+`<textarea aria-label="不合格原因（必填）" rows="4" data-custom placeholder="請輸入原因">${formatText(t.reason)}</textarea><p class="inputError" role="alert"></p>`,
 [['確認不合格',()=>{
 const value=$('workview').querySelector('[data-custom]').value.trim();
 if(!value){$('workview').querySelector('.inputError').textContent='請填寫原因。';return false}
 commit(value)
 },'confirmChoice']],t.pass?'取消':'保留原判定');return
 }
 const choices=causes.map(([title,reason])=>[`<b>${title}</b><small>${reason}</small>`,()=>commit(reason),'candidate']);
 choices.push(['自行填寫原因',()=>verdictDialog(n,true),'']);
 if(!t.pass)choices.push(['改回合格',()=>passTrack(n),'']);
 askJury(t.pass?'選擇不合格原因':'重選不合格原因',details+(!t.pass?`<p>原判定 · ${formatText(t.reason)}</p>`:''),choices,t.pass?'取消':'保留原判定')
}
function passTrack(n){
 const t=tracks[n];if(t.pass)return;
 t.pass=true;t.reason='';saveTrial();syncJury();flash(t.name+' 已改回合格')
}
function readBatch(){
 const slots=judging.picks.slice(),entries=[null,null],words=[],names=tracks.slice().sort((a,b)=>b.name.length-a.name.length);
 let part=-1;
 const error=s=>{throw Error(s)};
 for(const line of (judging.paste||'').split(/\r?\n/)){
 const head=line.trim().match(/^MVP\s*([12１２])(?:[.:：、)\s]+)(.+)$/i);
 if(head){
 part='1１'.includes(head[1])?0:1;
 if(entries[part])error('同一個 MVP 位置出現了兩次。');
 const text=head[2].replace(/^[@\s]+/,'');
 const t=names.find(t=>text.toLowerCase().startsWith(t.name.toLowerCase())&&/^(?:$|[\s:：、—-])/.test(text.slice(t.name.length)));
 if(!t?.pass)error('請核對 MVP '+(part+1)+' 的公開英文名與合格狀態。');
 entries[part]={n:t.index,lines:[text.slice(t.name.length).replace(/^[\s:：、—-]+/,'')]};continue
 }
 if(/^MVP\s*[\d１２]/i.test(line.trim()))error('請使用「MVP1 英文名」或「MVP2 英文名」。');
 if(/^(遺珠與回應|遺珠|評審感言|整週感言|感言|總評)(?=$|[\s：:])/.test(line.trim())){
 part=2;words.push(line.trim().replace(/^(遺珠與回應|遺珠|評審感言|整週感言|感言|總評)[\s：:]*/,''));continue
 }
 if(part===2)words.push(line);
 else if(part>=0)entries[part].lines.push(line);
 else if(line.trim())error('第一段請用 MVP1 或 MVP2 加上公開英文名開頭。')
 }
 if(!entries.some(Boolean))error('請至少填寫一位 MVP。');
 if(entries[0]&&entries[1]&&entries[0].n===entries[1].n)error('兩位 MVP 不能是同一人。');
 entries.forEach((e,k)=>{if(e){if(slots[1-k]===e.n)slots[1-k]=null;slots[k]=e.n}});
 const texts=slots.map((n,k)=>n===null?'':entries[k]?entries[k].lines.join('\n').trim():tracks[n].comment);
 return {slots,texts,speech:words.join('\n').trim()||judging.speech}
}
function showBatch(){
 let data;
 try{data=readBatch()}catch(err){flash(err.message);return}
 const {slots,texts,speech}=data;
 const details=slots.map((n,k)=>`<b>MVP ${k+1} · ${n!==null?formatText(tracks[n].name):'從缺'}</b>${summaryText(texts[k],'')}`).join('');
 askJury('核對貼上內容',`<p>套用後會更新草稿，保留原本的作品判定。</p>${details}<b>遺珠與回應</b>${summaryText(speech,'未填')}`,
 [['套用並核對評選',()=>{
 judging.picks=slots;judging.speech=speech;judging.paste='';
 tracks.forEach(t=>t.comment=texts[slots.indexOf(t.index)]||'');
 saveTrial();showJury('check')
 },'confirmChoice']],'回去修改')
}
function activeReview(){
 const pane=document.querySelector(`[data-theme="${judging.active}"] .reviewPane`);
 return pane?.offsetWidth?pane:[...document.querySelectorAll('.reviewPane')].find(p=>p.offsetWidth)||pane
}
function scrollJury(target,focus){
 const topBar=document.querySelector('.sticky');
 const y=getComputedStyle(topBar).position==='sticky'?topBar.getBoundingClientRect().bottom:0;
 if(!target)return;
 window.scrollBy(0,target.getBoundingClientRect().top-y-12);
 if(focus)target.focus({preventScroll:true})
}
function syncJury(target){
 const pin=judging.anchor;
 updateReview();
 const pane=activeReview();
 if(target){
 const el=pane?.querySelector(target);
 scrollJury(el,el?.matches('textarea'))
 }else if(pin!==null&&pin!==undefined){
 const after=pane?.querySelector(`.trackRow[data-track="${pin.index}"]`)||pane?.querySelector('.reviewTools');
 if(after)window.scrollBy(0,after.getBoundingClientRect().top-pin.top)
 }
 judging.anchor=null
}
function showJury(step,target){
 judging.step=step;judging.anchor=null;
 updateReview();
 const pane=activeReview(),focus=target?pane?.querySelector(target):null;
 if(focus){
 const heading=focus.closest('.juryCard')||focus;
 scrollJury(heading,false);if(focus.matches('textarea'))focus.focus({preventScroll:true})
 }else scrollJury(pane,false);
 $('announcer').textContent=pane?.querySelector('h3')?.textContent||'';
 refreshJuryDock()
}
function refreshJuryDock(){
 const dock=$('juryDock');
 if(!dock)return;
 if(!isWeb()||S.site!==4||judging.step!=='listen'||weekFeed.phase!=='ready'){dock.hidden=true;return}
 const pane=activeReview(),list=pane?.querySelector('.reviewList')?.getBoundingClientRect();
 const show=list&&list.top<100&&list.bottom>innerHeight-20;
 dock.hidden=!show;
 if(show){
 dock.querySelector('small').textContent='MVP '+selectedCount()+' / 2';
 dock.classList.toggle('isWood',pane.closest('.forest')!==null)
 }
}
window.addEventListener('scroll',refreshJuryDock,{passive:true});
window.addEventListener('resize',refreshJuryDock,{passive:true});
function judgingAction(action,n,button,side,keyboard){
 if(action==='retry'){weekFeed.phase='idle';updateReview();requestWeek();return}
 if(weekFeed.phase!=='ready'||!button.isConnected)return;
 if(action==='option'){
 const current=juryPrompt,entry=current?.options[n];
 if(!entry||current.step!==judging.step||!sameDraft(current.data,collectTrial())){
 $('workview').close();flash('評選已變動，請重新選擇。');return
 }
 if(entry[1]()===false)return;
 if(juryPrompt===current){$('workview').close();juryPrompt=null}
 return
 }
 judging.active=side;
 const section=button.closest('.theme');
 if(section)S.theme=side;
 const row=button.closest('.trackRow');
 judging.anchor=row?{index:Number(row.dataset.track),top:row.getBoundingClientRect().top}:null;
 if(judging.step==='listen'&&['notes','edit','speech','check'].includes(action)){
 const hits=[...activeReview().querySelectorAll('.trackRow')];
 const current=hits.find(el=>el.getBoundingClientRect().bottom>184);
 judging.returnTrack=row?Number(row.dataset.track):current&&current.getBoundingClientRect().top<innerHeight/2?Number(current.dataset.track):null
 }
 const t=tracks[n];
 const modalReset=()=>confirmJury('重新試選','將清除這個分頁的試選、草稿和開啟紀錄。','清除並重新開始',()=>{
 resetTrial();judging.paste='';showJury('listen');flash('已重設試用')
 });
 if(action==='copy'){copyWork(n);return}
 if(action==='reset'){modalReset();return}
 if(action==='original'||['result','post','done'].includes(action)){
 if(judging.confirmed)showJury(action==='original'?'result':action);return
 }
 if(action==='revise'&&judging.confirmed){showJury('notes');return}
 if(isReceipt())return;
 if(action==='abandon'){
 confirmJury('放棄修改','保留上次送出的試選結果，清除尚未確認的修改。','確定放棄',()=>{
 useTrial(judging.confirmed);judging.paste='';saveTrial();showJury('done')
 });return
 }
 if(action==='submit'){
 if(judging.step!=='check'||!judging.saved||!sameDraft(collectTrial(),judging.saved)){
 flash('內容已變動，請重新確認。');return
 }
 judging.confirmed=judging.saved;keepTrial();judging.paste='';showJury('done');return
 }
 if(action==='restore'&&judging.saved){
 confirmJury('還原草稿','將捨棄上次儲存之後的文字變更。','還原',()=>{
 useTrial(judging.saved);showJury('notes')
 });return
 }
 if(action==='erase'){
 if(!judging.speech){flash('感言目前是空白的。');return}
 confirmJury('清空感言','只會移除遺珠與回應，兩位 MVP 的推薦理由會保留。','清空感言',()=>{
 judging.speech='';saveTrial();showJury(judging.step,judging.step==='notes'?'.speechCard':'.recapSpeech')
 });return
 }
 if(action==='back'||action==='listen'&&judging.step==='notes'){
 const back=judging.returnTrack;
 if(back!==null)judging.filter=0;
 showJury('listen',back===null?null:'.trackRow[data-track="'+back+'"]');return
 }
 if(action==='listen'||action==='notes'){showJury(action);return}
 if(action==='speech'){showJury('notes','[data-field="speech"]');return}
 if(action==='edit'){
 if(judging.picks[n]===null)chooseMvp(n);
 else showJury('notes',`[data-slot="${n}"] textarea`);
 return
 }
 if(action==='decisions'||action==='jump'){
 judging.filter=0;showJury('listen',action==='jump'?`.trackRow[data-track="${n}"]`:'.reviewTools');return
 }
 if(action==='save'||action==='check'){
 saveTrial();
 if(action==='check')showJury('check');
 else {updateReview();flash(judging.stored?'草稿已儲存，可回 LINE 繼續。':'僅在本頁暫存，請勿重新整理。')}
 return
 }
 if(action==='choose'){chooseMvp(n);return}
 if(action==='cancel'){makeChoice(n,null);return}
 if(action==='move'){moveMvp(n);return}
 if(action==='replace'){
 askJury('改選 '+formatText(t.name),'<p>請選要更換的位置。</p>',judging.picks.map((id,k)=>['MVP '+(k+1)+' · '+formatText(tracks[id].name),()=>makeChoice(k,n)]));return
 }
 if(action==='paste'){showBatch();return}
 if(action==='pick0'||action==='pick1'){makeChoice(Number(action.slice(-1)),n);return}
 if(action==='pass'){passTrack(n);return}
 if(action==='fail'){verdictDialog(n);return}
 if(action==='filter')judging.filter=n;
 if(action==='brief'){judging.brief=!judging.brief;judging.expanded.clear()}
 if(action==='expand'){if(judging.expanded.has(n))judging.expanded.delete(n);else judging.expanded.add(n)}
 syncJury();
 if(keyboard)activeReview()?.querySelector(`[data-do="${button.dataset.do}"]`)?.focus({preventScroll:true})
}
document.addEventListener('click',markOpened);
document.addEventListener('auxclick',markOpened);
window.addEventListener('hashchange',()=>{
 if($('workview').open)$('workview').close();
 initialRoute()
});
function initialRoute(){
 if(location.hash==='#line'){beginRelay('resume',S.theme);return}
 if(['#review','#site'].includes(location.hash)||location.hash.startsWith('#sample-')){
 S.view=3;S.site=location.hash==='#site'?0:4;
 }
 render()
}

function list(i,focus=1){
 const query=S.search.trim().toLowerCase();
 const rows=focus===0?pieces.slice(0,3):pieces.filter(([song,artist,date,award])=>(focus===1||award)&&(`${song} ${artist}`.toLowerCase().includes(query)));
 return rows.map(row=>{
 const [song,artist,date,award]=row;
 return `<div class="tuple">${img(i,'item-'+[0,1,2][pieces.indexOf(row)%3])}<span><b>${song}</b><span class="detail">${artist}</span></span><span class="stamp">${award?'MVP　':''}${date}</span></div>`}).join('')||`<p class="empty">這組預覽曲目裡沒有符合的作品。</p>`
}
function website(i){
 const k=S.site,meta=['社團首頁','翻唱作品','MVP 精選輯','社團規則'];
 let content='';
 if(!k){
 content=`<div class="siteHome">${artPic(i,'profile-1','作品集')}<div class="siteRecent"><div class="siteTitle"><h3>2026 Q4 選曲</h3>${press('web:1','看更多作品')}</div>${list(i,0)}${actions(i,['MVP 精選輯','web:2'],['社團規則','web:3'])}</div></div>`
 }else if(k===1||k===2){
 content=(k===2?artPic(i,'news-3','主題週 MVP','widepic'):'')+`<div class="siteTitle"><h3>${meta[k]}</h3><span class="note">2026 Q4 選曲</span></div>
 <label class="find">${svg(5)}<input aria-label="搜尋歌名或歌手" placeholder="搜尋歌名或歌手" maxlength="80" type="search" autocomplete="off"></label><div class="songrows">${list(i,k)}</div>`
 }else if(k===4){content=reviewScreen(i)}else{
 content=`<div class="siteTitle"><h3>社團規則</h3><span class="note">重點摘錄</span></div><div class="ruleList">`+[
 ['每週練唱','週一 23:59 前選曲，週日 23:59 前交歌。心得可以晚一點補上。'],
 ['出題與評審','出題時寫下主題和選曲方向。專任評審當週免交作品，收件結束後有 7 天完成評選與講評。'],
 ['MVP 與請假','每 4 枚獎章換 1 點。每季前 3 次請假不扣點，超過可用點數折抵。'],
 ['驚喜活動','交換歌曲或合唱，兩週一起完成一首作品。評選時每人最多 2 票，不能選自己。']
 ].map(([a,b])=>`<section class="rules"><b>${a}</b><p>${b}</p></section>`).join('')+'</div>';
 }
 return `<div class="stage siteInner">
 <div class="logotype">${img(i,'avatar')}英唱小幫手<small>English Song Club</small></div>
 <nav class="siteNav" aria-label="社團網站預覽">${[0,1,2,4,3].map(j=>press('web:'+j,siteTabs[j],'',active(k===j))).join('')}</nav>
 <div class="webBody">${content}</div></div>`;
}
const widths=[0,390,768,1280],deviceNames=['自動','手機','平板','電腦'];
const isWeb=()=>S.view===3;
function deviceStrip(){
 const activeWidth=widths[S.device];
 return `<div class="deviceStrip" aria-label="切換預覽裝置" role="group">
 <div class="deviceChoices">${deviceNames.map((name,k)=>press('device:'+k,reviewGlyph(['both','phone','tablet','desktop'][k])+name,'deviceOpt',`${active(S.device===k)} title="${k?name+'版 '+widths[k]+' px':'依螢幕自動排版'}"`)).join('')}</div>
 ${activeWidth?`<span class="measure">${activeWidth} px</span>${press('fit',S.natural?'適合寬度':'原尺寸','fitToggle',active(S.natural))}`:''}
 </div>`
}
function siteFrame(i){
 return `<div class="siteScroll"><div class="siteBounds"><div class="siteCanvas" ${S.device?'style="width:'+widths[S.device]+'px"':''}>${website(i)}</div></div></div>`
}
function sizeSites(){
 let canResize=false;
 for(const canvas of document.querySelectorAll('.siteCanvas')){
 const bounds=canvas.parentElement,scroll=bounds.parentElement;
 const room=scroll.clientWidth;
 if(!room)continue;
 const w=widths[S.device]||room;
 if(w>room)canResize=true;
 const scale=S.natural?1:Math.min(1,room/w);
 bounds.style.width=S.device?Math.round(scale*w)+'px':'100%';
 canvas.style.transform=scale<1?'scale('+scale+')':'';
 bounds.style.height=S.device?Math.ceil(canvas.offsetHeight*scale)+'px':'';
 }
 const fit=document.querySelector('.fitToggle');
 if(fit)fit.hidden=!canResize
}
const measureSites=typeof ResizeObserver==='function'?new ResizeObserver(sizeSites):null;
function observeSites(){
 measureSites?.disconnect();
 if(!isWeb())return;
 for(const el of document.querySelectorAll('.siteCanvas,.siteScroll'))measureSites?.observe(el);
 sizeSites();
}
function presentation(i){
 const t=themes[i],chat=S.view===0;
 const style=chat?'chatSample':`${t.key} zone-${sectionFor(i)}`;
 return `<section data-theme="${i}" class="theme ${style}${S.theme===i?'':' off'}" style="${colors(i)}" aria-label="${label(i)}">
 <header class="themeName">${img(i,'avatar','','portrait')}<h2><em>${i+1}</em>${t.name}</h2></header>
 ${[menu,announcement,bio,siteFrame][S.view](i)}</section>`;
}

function render(){
 $('switch').innerHTML=screens.map((k,j)=>press('screen:'+j,svg(j)+k,'',active(S.view===j))).join('');
 $('mobile').innerHTML=themes.map((t,i)=>press('theme:'+i,`${img(i,'avatar')}<em>${i+1}</em>${t.name}`,'mobileTab',active(i===S.theme))).join('');
 $('subnav').innerHTML=S.view===1?`<nav aria-label="常用公告" class="topic">${[3,9,7,0].map(n=>press('news:'+n,news[n],'',active(S.news===n))).join('')}</nav>`:'';
 $('chooser').dataset.preview=isWeb()?['auto','phone','tablet','desktop'][S.device]:'';
 $('deviceBar').innerHTML=isWeb()?deviceStrip():'';
 $('showcase').classList.toggle('singleSite',isWeb()&&S.device>=2);
 $('showcase').innerHTML=themes.map((t,i)=>presentation(i)).join('');
 $('tip').textContent=chatTrial.active?'同分頁模擬，評選與訊息都不會傳到 LINE。':isWeb()&&S.site===4?'評審試用只留在此分頁，不會寫入正式評選。':hints[S.view];
 $('chooser').classList.toggle('reading',isWeb()&&S.site===4);
 observeSites();refreshJuryDock();
 if(isWeb()&&S.site===4)requestWeek();
 if(S.view===0)showRecent();
 document.querySelectorAll('.find input').forEach(q=>q.value=S.search);
}
function showRecent(){
 document.querySelectorAll('.chatStream').forEach(stream=>{
 const last=stream.querySelector('.exchange:last-child');
 if(!last){stream.scrollTop=0;return}
 if(last.classList.contains('liveTurn')){
 stream.scrollTop=Math.max(0,stream.scrollTop+last.getBoundingClientRect().top-stream.getBoundingClientRect().top-4);
 return
 }
 const card=last.querySelector('.chatCard');
 const top=stream.scrollTop+card.getBoundingClientRect().top-stream.getBoundingClientRect().top-10;
 stream.scrollTop=card.offsetHeight+16>stream.clientHeight?Math.max(0,top):stream.scrollHeight;
 });
}
function sayCommand(form){
 const input=form.querySelector('input');
 const key=input.value.trim().toUpperCase().replace(/\s+/g,'');
 if(['任務','我的任務','我輪值','我的評選','選MVP','評審進度','專任評審選MVP'].includes(key)){
 beginRelay(key.includes('任務')?'tasks':key==='我輪值'?'duty':key.includes('MVP')?'deck':'hub',Number(form.closest('[data-theme]').dataset.theme));return
 }
 for(let p of [S.page,...pages.map((_,k)=>k).filter(n=>n!==S.page)]){
 const j=titles[p].findIndex((v,k)=>[v,replies[p][k][0]].some(s=>s.toUpperCase().replace(/\s+/g,'')===key));
 if(j>=0){apply('menu:'+p+':'+j,input,false);return}
 }
 input.setCustomValidity('試試「選曲」、「交歌」或其他選單上的功能名稱。');
 input.reportValidity();
}
document.addEventListener('submit',e=>{
 if(e.target.matches('.relayComposer')){e.preventDefault();sendResponse(e.target);return}
 if(!e.target.matches('.localComposer'))return;
 e.preventDefault();sayCommand(e.target)
});
function apply(command,button,keyboard){
 const [type,a,b]=command.split(':'),n=Number(a);
 const owner=button.closest('[data-theme]');
 const prior=S.view,side=owner?Number(owner.dataset.theme):S.theme;
 if(type==='close'){$('imageview').close();return}
 if(type==='scale'){
 const box=$('lightbox'),up=box.classList.toggle('large');
 const wide=Math.max($('full').naturalWidth,Math.round(box.clientWidth*1.85));
 box.style.setProperty('--wide',wide+'px');
 $('scale').textContent=up?'縮小':'放大';
 box.scrollLeft=(box.scrollWidth-box.clientWidth)*.5;
 box.scrollTop=(box.scrollHeight-box.clientHeight)*.5;return
 }
 if(type==='zoom'){
 $('lightbox').classList.remove('large');$('scale').textContent='放大';
 const title=button.querySelector('img')?.alt||pages[S.page]+'選單';
 $('caption').textContent=themes[n].name+'　'+title;$('full').src=pic(n,b);$('full').alt=title;$('imageview').showModal();return
 }
 if(type==='line'){lineCommand(a,b,button,side);return}
 if(type==='menu'&&n===0&&Number(b)===0){beginRelay('tasks',side);return}
 if(type==='web'&&n===4&&S.view===0&&judging.saved&&!needToSave()){backToWeb(side);return}
 if(type==='chat'&&a==='reset'&&chatTrial.active)exitChatTrial();
 if(type==='web'||type==='screen'||type==='profile'||type==='menu'){
 if(chatTrial.active)exitChatTrial();
 if(type==='web'&&n===4)trialAddress('#review')
 }
 if(type==='line'){lineCommand(a,b,button,side);return}
 if(type==='menu'&&n===0&&Number(b)===0){beginRelay('tasks',side);return}
 if(type==='web'&&n===4&&S.view===0&&judging.saved&&!needToSave()){backToWeb(side);return}
 if(type==='chat'&&a==='reset'&&chatTrial.active)exitChatTrial();
 if(type==='web'||type==='screen'||type==='profile'||type==='menu'){
 if(chatTrial.active)exitChatTrial();
 if(type==='web'&&n===4)trialAddress('#review')
 }
 if(type==='line'){lineCommand(a,b,button,side);return}
 if(type==='menu'&&n===0&&Number(b)===0){beginRelay('tasks',side);return}
 if(type==='web'&&n===4&&S.view===0&&judging.saved&&!needToSave()){backToWeb(side);return}
 if(type==='chat'&&a==='reset'&&chatTrial.active)exitChatTrial();
 if(type==='web'||type==='screen'||type==='profile'||type==='menu'){
 if(chatTrial.active)exitChatTrial();
 if(type==='web'&&n===4)trialAddress('#review')
 }
 if(type==='line'){lineCommand(a,b,button,side);return}
 if(type==='menu'&&n===0&&Number(b)===0){beginRelay('tasks',side);return}
 if(type==='web'&&n===4&&S.view===0&&judging.saved&&!needToSave()){backToWeb(side);return}
 if(type==='chat'&&a==='reset'&&chatTrial.active)exitChatTrial();
 if(type==='web'||type==='screen'||type==='profile'||type==='menu'){
 if(chatTrial.active)exitChatTrial();
 if(type==='web'&&n===4)trialAddress('#review')
 }
 if(type==='linkClose'){$('workview').close();return}
 if(type==='judge'){judgingAction(a,Number(b),button,side,keyboard);return}
 if(isWeb()&&['theme','device','fit'].includes(type)){
 const top=document.querySelector('.sticky').getBoundingClientRect().bottom;
 const current=[...document.querySelectorAll('.trackRow')].find(row=>row.offsetWidth&&row.getBoundingClientRect().bottom>top);
 const stay=current&&current.getBoundingClientRect().top<top+20?current.dataset.track:null;
 if(type==='device'){S.device=n;S.natural=false}
 if(type==='fit')S.natural=!S.natural;
 if(type==='theme')S.theme=n;
 render();
 const frame=document.querySelector(`[data-theme="${S.theme}"]`);
 if(stay!==null){
 const row=frame.querySelector(`.trackRow[data-track="${stay}"]`);
 if(row)window.scrollBy(0,row.getBoundingClientRect().top-document.querySelector('.sticky').getBoundingClientRect().bottom-6)
 }
 if(keyboard)document.querySelector(`[data-do="${command}"]`)?.focus({preventScroll:true});
 $('announcer').textContent=label(S.theme)+'　'+deviceNames[S.device]+'　'+siteTabs[S.site];return
 }

 if(type==='theme'){
 S.theme=n;
 document.querySelectorAll('[data-theme]').forEach(el=>el.classList.toggle('off',Number(el.dataset.theme)!==n));
 document.querySelectorAll('.mobileTab').forEach((el,k)=>el.setAttribute('aria-pressed',String(n===k)));
 if(S.view===0)showRecent();
 $('announcer').textContent=label(n);return
 }
 if(type==='chat'){
 if(a==='try')return;
 if(a==='reset'){S.thread=[];S.picked=false}
 else S.mode=a==='fold'?'fold':a==='text'?'text':'menu';
 S.theme=side;render();
 const panel=document.querySelector('[data-theme="'+side+'"]');
 const target=panel.querySelector(S.mode==='text'?'.localComposer input':'.foldMenu');
 if(S.mode==='text'||keyboard)target?.focus({preventScroll:true});
 if(a==='reset')$('announcer').textContent='已清空模擬對話';
 return
 }
 if(type==='screen')S.view=n;
 if(type==='tab'){
 S.view=0;S.mode='menu';
 if(S.page!==n||prior!==0){S.page=n;S.button=0;S.picked=false}
 }
 if(type==='menu'){
 const j=Number(b);
 if(prior!==0){S.mode='menu';S.page=n}
 S.view=0;S.button=j;S.picked=n===S.page;
 sendTurn({p:n,j,text:titles[n][j]});
 }
 if(type==='news'){
 if(prior===0){sendTurn({notice:n,text:button.textContent.trim()});S.picked=false}
 else {S.view=1;S.news=n}
 }
 if(type==='profile'){S.view=2;S.profile=n}
 if(type==='web'){S.view=3;S.site=n;S.search=''}
 if(owner)S.theme=side;
 const fromStrip=button.closest('.strip');
 render();
 const latest=S.thread[S.thread.length-1];
 const caption=type==='tab'||!latest?pages[S.page]:latest.notice!=null?news[latest.notice]:replies[latest.p][latest.j][0];
 const title=[caption,news[S.news],profileNames[S.profile],siteTabs[S.site]][S.view];
 $('announcer').textContent=screens[S.view]+'　'+title;
 const panel=document.querySelector('[data-theme="'+side+'"]');
 if(keyboard){
 const same=[...(owner?panel:document).querySelectorAll('button[data-do]')].find(el=>!el.closest('[hidden]')&&el.dataset.do===command);
 const target=same||panel.querySelector('button')||$('switch').querySelector('[aria-pressed=true]');
 target?.focus({preventScroll:true});
 }
 if(type==='screen'||fromStrip||prior!==S.view||(type==='news'&&prior!==0)||type==='web'||(type==='profile'&&prior!==2))window.scrollTo({top:0,behavior:'auto'});
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');
 if(b)apply(b.dataset.do,b,e.detail===0);
 else if(e.target===$('imageview'))$('imageview').close();
 else if(e.target===$('workview'))$('workview').close();
});
document.addEventListener('input',e=>{
 if(e.target.matches('.localComposer input')){e.target.setCustomValidity('');return}
 if(e.target.matches('.relayComposer textarea')){
 e.target.setCustomValidity('');
 if(chatTrial.edit)chatTrial.edit.text=e.target.value;
 document.querySelectorAll('.relayComposer textarea').forEach(x=>{if(x!==e.target)x.value=e.target.value});return
 }
if(e.target.matches('[data-batch]')){
 judging.paste=e.target.value;
 document.querySelectorAll('[data-batch]').forEach(el=>{if(el!==e.target)el.value=e.target.value});
 return
 }
 if(e.target.matches('.judgeEntry textarea')){
 const {field,track}=e.target.dataset;
 const n=Number(track);
 if(field==='speech')judging.speech=e.target.value;
 else if(field==='comment'&&judging.picks.includes(n))tracks[n].comment=e.target.value;
 else return;
 document.querySelectorAll(`textarea[data-field="${field}"][data-track="${n}"]`).forEach(el=>{
 if(el!==e.target)el.value=e.target.value
 });
 updateTrialLabels();return
 }

 if(!e.target.matches('.find input'))return;
 S.search=e.target.value;
 document.querySelectorAll('.find input').forEach(el=>{if(el!==e.target)el.value=S.search});
 document.querySelectorAll('.songrows').forEach((el,i)=>el.innerHTML=list(i,S.site));
});
initialRoute();
