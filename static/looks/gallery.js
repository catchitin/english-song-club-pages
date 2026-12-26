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
const pic=(i,key)=>`./img/${themes[i].key}/${key}.${key.startsWith('menu-')?'jpg':key.startsWith('symbol-')?'svg':'webp'}?v=w6dark`;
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
 const id=kind==='menu'?icons[a][b]:kind==='news'?[10,7,4,4,13,14,2,13,4,4,5,7][a]:kind==='web'?[0,6,4,11,4][a]:9;
 return press(cmd,img(i,'symbol-'+id,'','btnIcon')+'<span>'+text+'</span>','action'+mod)
};
const actions=(i,...opts)=>`<div class="wrapbtn">${opts.map(([txt,cmd],k)=>actionButton(i,txt,cmd,k?' alt':'')).join('')}</div>`;
const replies=[
 [
 ['本週練唱','選好歌、交作品，再寫一點心得。',['選曲','menu:0:1'],['交歌','menu:0:2'],['寫心得','menu:0:3']],
 ['選曲','看看這季的題目，找一首想唱的歌。',['本季安排','menu:1:1'],['找唱過的歌','web:1']],
 ['交歌','私訊小幫手貼上作品連結，就能交歌。',['看作品集','web:1'],['交歌規則','web:3']],
 ['寫心得','寫下練唱時的新發現，或想分享給大家的話。',['回顧作品','web:1'],['回到 TO DO','menu:0:0']],
 ['評審','看看評審任務，或回顧歷週得獎作品。',['網頁評審','web:4'],['MVP 精選輯','web:2']],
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
 return `<div class="stage message"><div class="reply"><div class="replyTop">${img(i,'symbol-'+(15+p),'','scene')}<div class="replyText"><strong class="arttitle">${heading}</strong><p>${desc}</p></div></div>${actions(i,...buttons)}</div></div>`
}
const helperFace=i=>press('profile:0',img(i,'avatar','','chatFace'),'chatAvatar','aria-label="看英唱小幫手的個人檔案"');
function turn(i,entry){
 const {p,j,notice,text,time}=entry;
 const zone=notice==null?p:noticeZone(i,notice);
 const content=notice==null?richReply(i,p,j):noticeCard(i,notice);
 return `<div class="exchange">
 <div class="sentLine"><small>已讀<br>${time}</small><span>${text}</span></div>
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
 const bar=S.mode==='text'?`<form class="localComposer" autocomplete="off">
 ${press('chat:open',chatIcon('grid'),'keyboard','aria-label="回到圖文選單"')}
 <input type="text" placeholder="試打「選曲」" maxlength="24" enterkeyhint="send" aria-label="輸入選單功能名稱" autocomplete="off" autocorrect="off" spellcheck="false">
 <button type="submit" class="tryBtn" data-do="chat:try">試送</button></form>`
 :`<div class="menuBar">
 ${press('chat:text',chatIcon('keyboard'),'keyboard','aria-label="試打選單指令"')}
 ${press(open?'chat:fold':'chat:open',pages[p]+chatIcon('fold'),'foldMenu',`aria-expanded="${open}" aria-controls="menu${i}" aria-label="${open?'收合':'展開'}${pages[p]}選單"`)}
 </div>`;
 return `<div class="lineChat" aria-label="LINE 聊天室模擬">
 <header class="chatTitle">
 ${press('profile:0','英唱小幫手','chatName','aria-label="查看英唱小幫手的頭像與封面"')}<span>預覽</span>
 <div class="roomTools">${S.thread.length?press('chat:reset',chatIcon('erase'),'resetRoom','title="清空模擬對話" aria-label="清空模擬對話"'):''}
 ${press(`zoom:${i}:${src}`,svg(4),'zoomBtn','title="放大選單" aria-label="放大選單"')}</div></header>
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
 }catch{weekFeed.phase='error'}
 finally{clearTimeout(timeout)}
 if(S.view===3&&S.site===4)updateReview()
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
const judging={picks:[],filter:0,brief:false,expanded:new Set()};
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
function ballotRow(i,record){
 const {index:n,pass,reason,comment,seen}=record;
 const {name,song,artist,note,link,platform}=record;
 const selected=judging.picks.includes(n);
 const letters=Array.from(note),long=letters.length>60||note.split('\n').length>3;
 const short=judging.brief&&long&&!judging.expanded.has(n);
 const snippet=short?letters.slice(0,55).join('').split('\n').slice(0,3).join('\n').trimEnd()+'…':note;
 const action=(task,text,css,extra='')=>press('judge:'+task+':'+n,text,css,extra);
 const copy=action('copy',reviewGlyph('copy'),'copyWork',`aria-label="複製 ${formatText(name)} 的作品連結" title="複製作品連結"`);
 const pick=action('pick',img(i,'symbol-4')+(selected?'已選 MVP':'推薦 MVP'),'nominate',`${active(selected)} ${pass?'':'disabled'} aria-label="${formatText(name)} ${selected?'取消推薦':'推薦為'} MVP"`);
 const field=(field,label,value,placeholder)=>`<label class="judgeEntry">${label}<textarea rows="2" data-field="${field}" data-track="${n}" placeholder="${placeholder}" autocomplete="off">${formatText(value)}</textarea></label>`;
 return `<article class="trackRow${selected?' pickedTrack':''}" data-track="${n}" aria-label="${formatText(name)} 翻唱 ${formatText(song)}">
 <header class="trackTitle"><div class="numberCover">${String(n+1).padStart(2,'0')}</div>
 <div class="songDetails"><h4>${formatText(song)}</h4><p><b>${formatText(name)}</b> 翻唱${artist?` <span>· ${formatText(artist)}</span>`:''}</p></div></header>
 <div class="workLinks"><a data-work="${n}" href="${formatText(link)}" rel="noopener noreferrer" target="_blank" referrerpolicy="no-referrer" aria-label="在 ${platform} 開啟 ${formatText(name)} 的作品 ${formatText(song)}（新分頁）">${reviewGlyph('link')}<span>聽作品<small>${platform}</small></span></a>${copy}
 ${seen?'<span class="openedMark">已開啟</span>':''}</div>
 <div class="reflection"><strong>練唱心得</strong><p>${formatText(snippet)}</p>
 ${judging.brief&&long?action('expand',short?'展開全文':'收起全文','readWhole',`aria-expanded="${!short}"`):''}</div>
 <div class="verdict"><div role="group" aria-label="${formatText(name)} 的作品判定">${action('pass','合格','',active(pass))}${action('fail','不合格','',active(!pass))}</div>${pick}</div>
 ${!pass?field('reason','不合格原因（必填）',reason,'說明作品不符合的地方'):selected?field('comment','推薦理由',comment,'哪一段最打動你？'):''}
 </article>`
}
function reviewScreen(i){
 if(weekFeed.phase!=='ready')return loadingWeek();
 const total=tracks.length,opened=tracks.filter(t=>t.seen).length;
 const rows=tracks.filter(t=>judging.filter===0||(judging.filter===1?!t.seen:judging.picks.includes(t.index)));
 const empty=judging.filter===1?'每首作品的連結都開過了。':'還沒有推薦的 MVP。';
 return `<div class="reviewPane"><div class="reviewHead">${img(i,'symbol-15','','reviewArt')}
 <div><h3>作品評審</h3><p class="weekLabel">${formatText(weekFeed.label)}</p></div>
 </div>
 <div class="weekSummary"><p class="weekTopic" lang="en">${formatText(weekFeed.title)}</p>
 <p class="sampleInfo"><a href="${reviewSourceUrl()}" target="_blank" rel="noopener noreferrer">這週的公開作品</a>　試選不會送出</p></div>
 <div class="reviewTools"><div role="group" aria-label="篩選作品">${['全部','未開啟','MVP'].map((text,k)=>press('judge:filter:'+k,text,'',active(judging.filter===k))).join('')}</div>
 ${press('judge:brief',judging.brief?'全部展開':'精簡心得','compactNotes',active(judging.brief))}
 <span class="readStatus">已開啟 <b class="openCount">${opened}</b> / ${total} 首　·　MVP ${judging.picks.length} / 2</span></div>
 <div class="reviewList">${rows.map(t=>ballotRow(i,t)).join('')||`<div class="emptyTracks"><p>${empty}</p>${press('judge:filter:0','看全部作品')}</div>`}</div></div>`
}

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
 sizeSites();
}
function linkFallback(n){
 const box=$('workview');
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
 tracks[n].seen=true;
 S.theme=Number(link.closest('[data-theme]').dataset.theme);
 // Let the browser open the original URL before changing any of the list.
 setTimeout(()=>{
 if(!isWeb()||S.site!==4)return;
 if(judging.filter===1){updateReview();return}
 document.querySelectorAll(`.trackRow[data-track="${n}"] .workLinks`).forEach(row=>{
 if(!row.querySelector('.openedMark'))row.insertAdjacentHTML('beforeend','<span class="openedMark">已開啟</span>')
 });
 document.querySelectorAll('.openCount').forEach(node=>node.textContent=String(tracks.filter(t=>t.seen).length));
 sizeSites()
 },0)
}
function judgingAction(action,n,button,side,keyboard){
 if(action==='retry'){weekFeed.phase='idle';updateReview();requestWeek();return}
 const t=tracks[n],owner=button.closest('[data-theme]'),row=button.closest('.trackRow');
 const before=row?.getBoundingClientRect().top;
 const old=button.dataset.do;
 if(action==='copy'){
 copyWork(n);return
 }
 if(action==='filter')judging.filter=n;
 if(action==='brief'){judging.brief=!judging.brief;judging.expanded.clear()}
 if(action==='expand'){if(judging.expanded.has(n))judging.expanded.delete(n);else judging.expanded.add(n)}
 if(action==='pass'||action==='fail'){
 t.pass=action==='pass';
 if(!t.pass&&judging.picks.includes(n)){
 judging.picks=judging.picks.filter(k=>k!==n);flash('已取消 '+t.name+' 的 MVP 推薦')
 }
 }
 if(action==='pick'){
 if(!t.pass)return;
 if(judging.picks.includes(n))judging.picks=judging.picks.filter(k=>k!==n);
 else if(judging.picks.length<2)judging.picks.push(n);
 else {flash('最多推薦 2 位，請先取消一位。');return}
 }
 updateReview();
 const target=owner?.querySelector(`[data-do="${old}"]`);
 if(row&&target){
 const after=target.closest('.trackRow').getBoundingClientRect().top;
 if(Math.abs(after-before)>1)window.scrollBy(0,after-before)
 }
 if(keyboard)target?.focus({preventScroll:true})
}
document.addEventListener('click',markOpened);
document.addEventListener('auxclick',markOpened);
window.addEventListener('hashchange',()=>{
 if($('workview').open)$('workview').close();
 initialRoute()
});
function initialRoute(){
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
 $('tip').textContent=isWeb()&&S.site===4?'評審試用只留在這個頁面，重新整理就會清除。':hints[S.view];
 $('chooser').classList.toggle('reading',isWeb()&&S.site===4);
 observeSites();
 if(isWeb()&&S.site===4)requestWeek();
 if(S.view===0)showRecent();
 document.querySelectorAll('.find input').forEach(q=>q.value=S.search);
}
function showRecent(){
 document.querySelectorAll('.chatStream').forEach(stream=>{
 const last=stream.querySelector('.exchange:last-child');
 if(!last){stream.scrollTop=0;return}
 const card=last.querySelector('.chatCard');
 const top=stream.scrollTop+card.getBoundingClientRect().top-stream.getBoundingClientRect().top-10;
 stream.scrollTop=card.offsetHeight+16>stream.clientHeight?Math.max(0,top):stream.scrollHeight;
 });
}
function sayCommand(form){
 const input=form.querySelector('input');
 const key=input.value.trim().toUpperCase().replace(/\s+/g,'');
 for(let p of [S.page,...pages.map((_,k)=>k).filter(n=>n!==S.page)]){
 const j=titles[p].findIndex((v,k)=>[v,replies[p][k][0]].some(s=>s.toUpperCase().replace(/\s+/g,'')===key));
 if(j>=0){apply('menu:'+p+':'+j,input,false);return}
 }
 input.setCustomValidity('試試「選曲」、「交歌」或其他選單上的功能名稱。');
 input.reportValidity();
}
document.addEventListener('submit',e=>{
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
 if(e.target.matches('.judgeEntry textarea')){
 const {field,track}=e.target.dataset;
 if(!['reason','comment'].includes(field))return;
 const n=Number(track);
 tracks[n][field]=e.target.value;
 document.querySelectorAll(`textarea[data-field="${field}"][data-track="${n}"]`).forEach(el=>{
 if(el!==e.target)el.value=e.target.value
 });
 return
 }

 if(!e.target.matches('.find input'))return;
 S.search=e.target.value;
 document.querySelectorAll('.find input').forEach(el=>{if(el!==e.target)el.value=S.search});
 document.querySelectorAll('.songrows').forEach((el,i)=>el.innerHTML=list(i,S.site));
});
initialRoute();
