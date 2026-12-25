// @ts-nocheck
// ---------- sample data (invented songs, artists and friends) ----------
const hill=(y,a,l,ph,f)=>{let d=`M0 200V${y}`;for(let x=0;x<=200;x+=5)d+=`L${x} ${(y+a*Math.sin((x/l+ph)*6.283)).toFixed(1)}`;return `<path d="${d}V200Z" fill="${f}"/>`};
const rng=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296;
const ART=[
 // Paper Lanterns
 ()=>`<defs><linearGradient id="ga" x2="0" y2="1"><stop stop-color="#2a0f38"/><stop offset=".55" stop-color="#8c2a3c"/><stop offset="1" stop-color="#f2703a"/></linearGradient><radialGradient id="gb"><stop stop-color="#fff1c9"/><stop offset=".45" stop-color="#ffb055"/><stop offset="1" stop-color="#ee5a2c"/></radialGradient></defs><rect width="200" height="200" fill="url(#ga)"/>`+[[62,122,34],[138,78,24],[104,42,13],[166,142,15],[30,52,10],[172,34,7],[78,68,7]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r*1.7}" fill="#ff9d4a" opacity=".16"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*1.18}" fill="url(#gb)"/><rect x="${x-r*.32}" y="${y-r*1.26}" width="${r*.64}" height="${r*.16}" fill="#4a1526"/><rect x="${x-r*.32}" y="${y+r*1.1}" width="${r*.64}" height="${r*.16}" fill="#4a1526"/>`).join(''),
 // Slow Tide
 ()=>`<rect width="200" height="200" fill="#0c2f52"/><circle cx="132" cy="70" r="36" fill="#f3ead2"/>`+hill(92,5,130,.1,'#14557c')+hill(114,7,110,.4,'#1d7f97')+hill(138,8,150,.7,'#58b9b4')+hill(166,6,120,.2,'#bfe6d4'),
 // Kite Season
 ()=>`<rect width="200" height="200" fill="#7cc3e6"/><path d="M0 150Q60 120 200 160V200H0Z" fill="#3b91c2"/>`+[[70,72,44,'#e63f2b','#ffd35a',-14],[146,44,20,'#ffffff','#e63f2b',18],[150,122,26,'#ffd35a','#1c4f86',8]].map(([x,y,r,c,d,a])=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 ${r}Q${r*.5} ${r*1.7} 0 ${r*2.6}" fill="none" stroke="#143b5e" stroke-width="1.4"/><path d="M0 ${-r}L${r*.78} 0L0 ${r}L${-r*.78} 0Z" fill="${c}"/><path d="M0 ${-r}L${r*.78} 0L0 ${r}Z" fill="${d}"/></g>`).join(''),
 // Night Bus
 ()=>{const r=rng(9);let s='<rect width="200" height="200" fill="#121029"/>';const c=['#ffb13d','#ff5a3c','#5a78ff','#ffe2a6','#ff8a3d'];for(let i=0;i<26;i++){const y=14+i*7,w=30+r()*130,x=r()*190-30;s+=`<rect x="${x}" y="${y}" width="${w}" height="${2+r()*3.4}" rx="2.5" fill="${c[r()*5|0]}" opacity="${.35+r()*.65}"/>`}return s},
 // Marigold
 ()=>{let s='<rect width="200" height="200" fill="#12402f"/>';[[16,78,17,'#e8650e'],[14,60,15,'#ff8a1f'],[12,42,12,'#ffae35'],[9,25,8,'#ffd25e']].forEach(([n,r,w,c],k)=>{for(let i=0;i<n;i++)s+=`<ellipse cx="100" cy="${100-r*.62}" rx="${w}" ry="${r*.46}" fill="${c}" transform="rotate(${360/n*i+k*9} 100 100)"/>`});return s+'<circle cx="100" cy="100" r="9" fill="#a83c06"/>'},
 // Glasshouse
 ()=>{const c=['#0d3b2e','#1c6b50','#8fd081','#d5efae','#3fa06c'];let s='<rect width="200" height="200" fill="#0d3b2e"/>';const r=rng(4);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const k=r()*4|0;s+=`<g transform="translate(${x*50+25} ${y*50+25}) rotate(${k*90})"><rect x="-25" y="-25" width="50.5" height="50.5" fill="${c[(x+y*2)%5]}"/><path d="M-25 25A50 50 0 0 1 25 -25A50 50 0 0 1 -25 25Z" fill="${c[(x*3+y+2)%5]}"/></g>`}return s},
 // Static Bloom
 ()=>{let s='<rect width="200" height="200" fill="#5c0c2b"/>';for(let i=9;i>0;i--){let d='';for(let a=0;a<=360;a+=5){const t=a*Math.PI/180,q=i*12.5*(1+.13*Math.sin(5*t+i*.55));d+=(a?'L':'M')+(104+q*Math.cos(t)).toFixed(1)+' '+(98+q*Math.sin(t)).toFixed(1)}s+=`<path d="${d}Z" fill="${['#ff7aa5','#c81d55','#ffc4d4','#8c1640'][i%4]}"/>`}return s},
 // Second Monsoon
 ()=>{const r=rng(21);let s='<rect width="200" height="200" fill="#17424d"/>';for(let i=0;i<70;i++){const x=r()*240-10,y=r()*200,l=10+r()*30;s+=`<path d="M${x} ${y}l${-l*.35} ${l}" stroke="#8fc7c4" stroke-width="${1+r()*1.6}" opacity="${.25+r()*.6}" stroke-linecap="round"/>`}return s+'<path d="M52 128A48 48 0 0 1 148 128Q136 118 124 128Q112 118 100 128Q88 118 76 128Q64 118 52 128Z" fill="#f4c24c"/><path d="M100 126V164Q100 174 90 172" fill="none" stroke="#f4c24c" stroke-width="4" stroke-linecap="round"/>'},
 // Rooftop
 ()=>{const r=rng(33);let s='<rect width="200" height="200" fill="#2b3280"/><circle cx="62" cy="62" r="30" fill="#e9ecff"/>';[[0,120,46],[40,92,40],[76,134,36],[108,74,42],[146,112,54]].forEach(([x,y,w],i)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="200" fill="${['#141845','#1b2059','#10133a','#191e52','#12163f'][i]}"/>`;for(let a=y+10;a<192;a+=13)for(let b=x+7;b<x+w-8;b+=11)if(r()>.55)s+=`<rect x="${b}" y="${a}" width="5" height="7" fill="${r()>.5?'#ffd98a':'#8d9bff'}"/>`});return s},
 // Copper Wire
 ()=>{let s='<rect width="200" height="200" fill="#1d0f0a"/>';for(let i=0;i<17;i++)s+=`<path d="M-5 ${30+i*8}C60 ${-30+i*18} 130 ${230-i*12} 205 ${60+i*6}" fill="none" stroke="hsl(${22+i} ${64+i}% ${34+i*2.6}%)" stroke-width="2.6"/>`;return s}
,
 // Low Ceiling
 ()=>{let s='<rect width="200" height="200" fill="#e8c9a0"/>';['#c98d5a','#a35d3f','#743a35','#43232c','#f3dcb4'].forEach((c,i)=>{const k=22+i*19;s+=`<rect x="${k}" y="${k*.7}" width="${200-2*k}" height="${200-k*1.5}" fill="${c}"/>`});return s},
 // Harbour Road
 ()=>`<rect width="200" height="200" fill="#f6b48a"/><circle cx="100" cy="104" r="46" fill="#e8543f"/><rect y="108" width="200" height="92" fill="#27405c"/><path d="M92 108H108L176 200H24Z" fill="#16273b"/><path d="M99 118h2l1 14h-4zM97.5 144h5l2 20h-9zM95 176h10l2 24h-14z" fill="#f6e3b8"/>`,
 // Two Spoons of Sugar
 ()=>`<rect width="200" height="200" fill="#2f6f6a"/><circle cx="96" cy="104" r="70" fill="#f4ead6"/><circle cx="96" cy="104" r="54" fill="#d9c9a8"/><circle cx="96" cy="104" r="46" fill="#a4582a"/><path d="M66 92a32 32 0 0 1 40-18" stroke="#d58a52" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="150" y="28" width="9" height="120" rx="4.5" fill="#e9b949" transform="rotate(24 154 88)"/><ellipse cx="176" cy="36" rx="13" ry="19" fill="#e9b949" transform="rotate(24 176 36)"/>`,
 // First Light
 ()=>{const c=['#26335f','#4a4a86','#8a5f96','#cf7d8c','#f3a37c','#fbd08a','#fdeeb8'];return c.map((k,i)=>`<rect y="${i*22}" width="200" height="24" fill="${k}"/>`).join('')+'<path d="M0 200V150L34 128L66 148L104 112L146 150L172 134L200 152V200Z" fill="#1a2144"/>'},
 // Cassette for Zoya
 ()=>`<rect width="200" height="200" fill="#f0567c"/><rect x="26" y="50" width="148" height="100" rx="9" fill="#26202e"/><rect x="38" y="62" width="124" height="56" rx="4" fill="#fbe9d2"/><rect x="38" y="62" width="124" height="12" fill="#ffc23d"/><rect x="62" y="82" width="76" height="26" rx="13" fill="#26202e"/><circle cx="76" cy="95" r="8" fill="#fbe9d2"/><circle cx="124" cy="95" r="8" fill="#fbe9d2"/><path d="M62 150L70 128H130L138 150Z" fill="#463c54"/>`,
 // Blue Hour
 ()=>{let s='<rect width="200" height="200" fill="#1b2f6b"/>';const r=rng(12);for(let y=0;y<5;y++)for(let x=0;x<5;x++)s+=`<rect x="${14+x*36}" y="${14+y*36}" width="28" height="28" rx="2" fill="${['#2a4592','#3b62bd','#7fa4ea','#f8d477','#223a80'][r()*5|0]}"/>`;return s},
 // Paper Boat
 ()=>`<rect width="200" height="200" fill="#dfe9e4"/>`+hill(134,5,90,.2,'#9cc4c0')+hill(154,5,110,.6,'#5a9a9c')+hill(176,4,100,.1,'#2c6673')+`<path d="M44 124H156L132 152H68Z" fill="#e4553b"/><path d="M100 62L132 124H68Z" fill="#fff"/><path d="M100 62L132 124H100Z" fill="#c9d6d2"/>`,
 // Long Way Down
 ()=>{let s='<rect width="200" height="200" fill="#f2c230"/>';for(let i=0;i<8;i++)s+=`<path d="M${i*25} ${i*25}H200V${i*25+25}H${i*25}Z" fill="${i%2?'#1d1b26':'#e07a1f'}"/>`;return s}
];

const ROWS=[
 ['Paper Lanterns','Nila Rao','Monsoon Letters',228,1,41,8.7,['#210c26','#78243a','#ff7a3c','#ffb681'],1,1,2],
 ['Slow Tide','Harbour Lights','Low Water',261,2,37,9.9,['#071c31','#14567a','#4fb9b9','#a8e8e2'],1,0,3],
 ['Kite Season','The Terrace Band','Kite Season',185,0,29,7.1,['#0b2940','#22709f','#f0563c','#ffd76f'],1,1,1],
 ['Night Bus to Pune','Arjun Vale','Milestones',312,4,24,11.9,['#100e24','#353073','#ffab35','#ffcb78'],1,0,6],
 ['Marigold','Ila & the Quiet','Marigold',177,3,22,6.8,['#0a2519','#1c5c40','#ff8a1f','#ffc062'],1,0,4],
 ['Glasshouse','Fern Theory','Understory',242,1,18,9.2,['#08221a','#17664d','#8fd081','#c9f2a8'],1,0,9],
 ['Static Bloom','Vanta Choir','Static Bloom',213,2,16,8.1,['#2b0715','#8c1640','#ff6f9c','#ffb9cd'],1,0,11],
 ['Second Monsoon','Nila Rao','Monsoon Letters',284,3,15,10.8,['#0a2027','#1f5a66','#f4c24c','#ffdc86'],1,1,12],
 ['Rooftop, 2 a.m.','Dev Sarin','Single',199,0,12,7.6,['#11143a','#3b43a0','#98a5ff','#cbd3ff'],1,1,2],
 ['Copper Wire','Arjun Vale','Milestones',231,0,9,8.8,['#1d0f0a','#6d3219','#e0864a','#f8ba8f'],0,0,5],
 ['Low Ceiling','Paces','Low Ceiling',206,0,4,7.9,['#2a161b','#743a35','#e8c9a0','#f3dcb4'],0,0,8],
 ['Harbour Road','Harbour Lights','Low Water',254,0,8,9.7,['#16273b','#27405c','#e8543f','#ffb796'],1,0,10],
 ['Two Spoons of Sugar','Ila & the Quiet','Kitchen Sessions',168,0,6,6.4,['#10302d','#2f6f6a','#e9b949','#f2d07f'],0,1,14],
 ['First Light, Thane','Dev Sarin','Commuter',273,0,5,10.4,['#1a2144','#4a4a86','#f3a37c','#fbd08a'],0,0,19],
 ['Cassette for Zoya','Paces','Low Ceiling',192,0,7,7.3,['#26202e','#7a2743','#f0567c','#ffb1c5'],1,0,23],
 ['Blue Hour','Fern Theory','Understory',298,0,3,11.4,['#101c42','#2a4592','#7fa4ea','#f8d477'],0,0,31],
 ['Paper Boat','The Terrace Band','Kite Season',221,2,11,8.4,['#12303a','#2c6673','#e4553b','#ffb3a1'],1,0,16],
 ['Long Way Down','Vanta Choir','Stairwell',247,4,10,9.4,['#1d1b26','#5e3a12','#e07a1f','#f7d25e'],1,0,20],
];
const NAMES=['Asha Rao','Meera','Rahul','Anika','Kabir','Zoya'];
const ts=(ms)=>({toMillis:()=>ms,toDate:()=>new Date(ms)});
const DAY=864e5, T=Date.now();
const cover=(i)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${ART[i%ART.length]()}</svg>`);
let songs=ROWS.map(([title,artist,album,sec,by,plays,mb,pal,pub,dl,days],i)=>({id:'s'+i,title,artist,album,durationSec:sec,by,plays,cloudinaryPublicId:'strum/songs/s'+i,audioUrl:'x',format:'mp3',bytes:Math.round(mb*1048576),coverPublicId:'cover/'+i,coverUrl:cover(i),searchKeywords:[],deleted:false,isPublic:!!pub,dupKey:pub?'k'+i:null,createdAt:ts(T-days*DAY)}));
songs.push({...songs[9],id:'d1',title:'Demo 3 (rough)',artist:'Paces',deleted:true,isPublic:false,bytes:3e6});
const uidOf=(b)=>'u'+b;
const empty=new URLSearchParams(location.search).has('empty');
const L={};const on=(k,f)=>{(L[k]??=new Set()).add(f);queueMicrotask(()=>L[k].has(f)&&f());return()=>L[k].delete(f)};const fire=(...ks)=>ks.forEach(k=>L[k]?.forEach(f=>f()));
const strip=({by,plays,...s})=>s;
const pubSong=(s)=>({...strip(s),owner:{uid:uidOf(s.by),name:NAMES[s.by]}});
export const subscribeSongs=(uid,del,next)=>on('songs',()=>next(empty?[]:songs.filter(s=>s.by===0&&s.deleted===del).sort((a,b)=>b.createdAt.toMillis()-a.createdAt.toMillis()).map(strip)));
export const subscribePublicSongs=(next)=>on('songs',()=>next(songs.filter(s=>s.isPublic&&!s.deleted).sort((a,b)=>b.createdAt.toMillis()-a.createdAt.toMillis()).map(pubSong)));
const patchSong=(id,p)=>{songs=songs.map(s=>s.id===id?{...s,...p}:s)};
export const addSong=async(uid,x)=>{const id='n'+songs.length;songs.push({...x,id,by:0,plays:0,deleted:false,isPublic:false,dupKey:null,searchKeywords:[],createdAt:ts(Date.now())});fire('songs');return id};
export const updateSongInfo=async(o,s,p)=>{patchSong(s.id,p);fire('songs')};export const adminUpdateSongInfo=updateSongInfo;
export const setSongsPublic=async(o,list,isPublic)=>{list.forEach(s=>patchSong(s.id,{isPublic}));fire('songs');return{changed:list,duplicates:[]}};
export const rebuildDuplicateIndex=async()=>({claimed:0,failed:0,duplicates:[]});
export const softDeleteSongs=async(u,ids)=>{ids.forEach(i=>patchSong(i,{deleted:true}));fire('songs')};export const restoreSongs=async(u,ids)=>{ids.forEach(i=>patchSong(i,{deleted:false}));fire('songs')};export const hardDeleteSongs=async(u,ids)=>{songs=songs.filter(s=>!ids.includes(s.id));fire('songs')};
const s=(...n)=>n.map(i=>'s'+i);const who=(b)=>({uid:uidOf(b),name:NAMES[b]});
let lists=[
 {id:'p1',by:0,name:'Friday drive',songIds:s(0,3,8,1,9,5,7,2),folderId:null,isPublic:true,collaborative:true,description:'Windows down. Nothing under 90 bpm after the toll.',addedBy:{s3:who(4),s5:who(1)}},
 {id:'p2',by:0,name:'Rain on glass',songIds:s(7,1,15,12,5),folderId:null,isPublic:false,description:null},
 {id:'p3',by:0,name:'Terrace, golden hour',songIds:s(2,8,4,14,16),folderId:'f1',isPublic:false,description:null},
 {id:'p4',by:0,name:'Meera’s wedding',songIds:s(4,6,2,0,14,11),folderId:'f2',isPublic:true,description:'For the drive back, not the dance floor.'},
 {id:'p5',by:0,name:'Focus',songIds:s(13,15,10),folderId:null,isPublic:false,description:null},
 {id:'p6',by:0,name:'To sort out',songIds:[],folderId:'f1',isPublic:false,description:null},
 {id:'q1',by:1,name:'Monsoon kitchen',songIds:s(7,0,4,5,11),isPublic:true,collaborative:true,description:'Songs for cooking while it pours. Add yours.',addedBy:{s4:who(3),s11:who(0)}},
 {id:'q2',by:2,name:'Night shift classics',songIds:s(1,6,3,16,17),isPublic:true,description:null},
 {id:'q3',by:3,name:'Songs my dad likes',songIds:s(4,7,0,2),isPublic:true,description:'He would deny most of these.'},
 {id:'q4',by:4,name:'Gym, reluctantly',songIds:s(17,6,3,8),isPublic:true,description:null},
].map((l,i)=>({coverUrl:null,collaborative:false,addedBy:{},createdAt:ts(T-i*DAY),updatedAt:ts(T-i*DAY),...l}));
const up=(id,p)=>{lists=lists.map(l=>l.id===id?{...l,...(typeof p==='function'?p(l):p)}:l);fire('lists')};
export const toPlaylist=(id,d)=>({id,...d});export const cleanName=(n)=>n.trim();
export const subscribePlaylists=(u,next)=>on('lists',()=>next(empty?[]:lists.filter(l=>l.by===0).map(({by,...l})=>l)));
export const subscribePublicPlaylists=(next)=>on('lists',()=>next(lists.filter(l=>l.isPublic).map(({by,...l},i)=>({...l,ownerUid:uidOf(by),ownerName:NAMES[by],sharedAtMs:T-i*DAY}))));
export const createPlaylist=async(u,name,folderId=null)=>{const id='c'+lists.length;lists=[...lists,{id,by:0,name:name.trim(),songIds:[],folderId,isPublic:false,collaborative:false,addedBy:{},description:null,coverUrl:null,createdAt:ts(Date.now()),updatedAt:ts(Date.now())}];fire('lists');return id};
export const renamePlaylist=async(u,id,name)=>up(id,{name});export const setDescription=async(u,id,d)=>up(id,{description:d||null});export const addSongs=async(u,id,x)=>up(id,l=>({songIds:[...new Set([...l.songIds,...x])]}));export const removeSong=async(u,id,x)=>up(id,l=>({songIds:l.songIds.filter(i=>i!==x)}));export const reorderSongs=async(u,id,songIds)=>up(id,{songIds});export const movePlaylist=async(u,id,folderId)=>up(id,{folderId});export const deletePlaylist=async(u,id)=>{lists=lists.filter(l=>l.id!==id);fire('lists')};
export const applyPublishPlan=async(o,plan)=>{plan.toShare.forEach(x=>patchSong(x.id,{isPublic:true}));fire('songs')};export const publishPlaylist=async(o,p,songIds)=>up(p.id,{isPublic:true,songIds});export const unpublishPlaylist=async(u,id)=>up(id,{isPublic:false,collaborative:false});export const setCollaborative=async(u,id,collaborative)=>up(id,{collaborative});export const contributeSongs=async(me,o,id,x)=>up(id,l=>({songIds:[...l.songIds,...x],addedBy:{...l.addedBy,...Object.fromEntries(x.map(i=>[i,me]))}}));export const removeContribution=async(o,id,x)=>up(id,l=>({songIds:l.songIds.filter(i=>i!==x)}));export const duplicatePlaylist=async(u,p)=>{const id=await createPlaylist(u,p.name+' (copy)',p.folderId);up(id,{songIds:p.songIds,description:p.description});return id};
let folders=[{id:'f1',name:'Weekends',parentId:null,order:0,createdAt:null},{id:'f2',name:'Festivals',parentId:'f1',order:0,createdAt:null}];
export const toFolder=(id,d)=>({id,...d});export const subscribeFolders=(u,next)=>on('folders',()=>next(empty?[]:folders));export const createFolder=async(u,name,parentId)=>{folders=[...folders,{id:'g'+folders.length,name,parentId,order:9,createdAt:null}];fire('folders')};export const renameFolder=async(u,id,name)=>{folders=folders.map(f=>f.id===id?{...f,name}:f);fire('folders')};export const moveFolder=async(u,id,parentId)=>{folders=folders.map(f=>f.id===id?{...f,parentId}:f);fire('folders')};export const reorderFolders=async()=>{};export const deleteFolder=async(u,f)=>{folders=folders.filter(x=>x.id!==f.id);fire('folders')};
let pins=['q1'];export const setPinned=async(u,id,p)=>{pins=p?[...pins,id]:pins.filter(x=>x!==id);fire('pins')};export const subscribePinnedIds=(u,next)=>on('pins',()=>next(pins));
const rs=(i,by=null)=>{const x=songs[i];return{id:x.id,title:x.title,artist:x.artist,album:x.album,durationSec:x.durationSec,cloudinaryPublicId:x.cloudinaryPublicId,format:'mp3',coverPublicId:x.coverPublicId,coverUrl:x.coverUrl,owner:who(x.by),requestedBy:by===null?null:who(by)}};
const base={closing:false,createdAt:null,startedAtMs:null,songs:[]};
let rooms=[{...base,id:'u2',ownerUid:'u2',ownerName:'Rahul',name:'Late Shift',genre:'Indie, slow',activeTimes:'10 pm to 1 am',description:'Whatever keeps us awake. Requests open.',songs:[rs(9),rs(1,1),rs(16),rs(3,4),rs(6),rs(5)],startedAtMs:Date.now()-(231+96)*1000},
 {...base,id:'u0',ownerUid:'u0',ownerName:NAMES[0],name:'Sunday Slow',genre:'Acoustic',activeTimes:'Sundays, 9 to 11 am',description:'Coffee first, then talking.',songs:[rs(2),rs(12),rs(14),rs(4)]},
 {...base,id:'u1',ownerUid:'u1',ownerName:'Meera',name:'Chai Break',genre:'Old Hindi, new covers',activeTimes:'Weekdays, 4 to 5 pm',description:null},{...base,id:'u5',ownerUid:'u5',ownerName:'Zoya',name:'Basement Tapes',genre:'Lo-fi',activeTimes:'Fri to Sun, after 11 pm',description:null}];
let reqs={},here={u2:[2,1,3,4,5]};
export const toRoom=(id,d)=>({id,...d});export const subscribeRooms=(next)=>on('rooms',()=>next(empty?[]:rooms));export const subscribeRoom=(id,next)=>on('rooms',()=>next(rooms.find(r=>r.id===id)??null));
const upRoom=(id,p)=>{rooms=rooms.map(r=>r.id===id?{...r,...p}:r);fire('rooms')};
export const createRoom=async(o,d)=>{rooms=[...rooms,{...base,id:o.uid,ownerUid:o.uid,ownerName:o.name,...d}];fire('rooms')};export const updateRoomDetails=async(id,d)=>upRoom(id,d);export const saveSession=async(id,x)=>upRoom(id,x);
export const openRoom=async(id,x)=>{upRoom(id,x);here[id]=[1,4];setTimeout(()=>{reqs[id]=[{id:'u1_0',uid:'u1',name:'Meera',song:rs(0),createdAtMs:Date.now()},{id:'u4_0',uid:'u4',name:'Kabir',song:rs(17),createdAtMs:Date.now()}];fire('reqs')},900)};
export const deleteRoom=async(id)=>{rooms=rooms.filter(r=>r.id!==id);fire('rooms')};
export const subscribeRequests=(id,next)=>on('reqs',()=>next(reqs[id]??[]));export const addRequest=async(id,rid,me,song)=>{reqs[id]=[...(reqs[id]??[]),{id:rid,uid:me.uid,name:me.name,song,createdAtMs:Date.now()}];fire('reqs')};export const removeRequest=async(id,rid)=>{reqs[id]=(reqs[id]??[]).filter(r=>r.id!==rid);fire('reqs')};export const acceptRequest=async(id,rid,x)=>{await removeRequest(id,rid);upRoom(id,x)};
export const markListening=async(id,me)=>{(here[id]??=[]).includes(0)||here[id].unshift(0);fire('here')};export const stopListening=async(id)=>{here[id]=(here[id]??[]).filter(x=>x!==0);fire('here')};export const subscribeListeners=(id,next)=>on('here',()=>next((here[id]??[]).map(b=>({...who(b),seenAtMs:Date.now()}))));export const countListeners=async(id)=>(here[id]??[]).length;
export const writeClock=async()=>{const n=Date.now();return{savedAtMs:n,readMs:n}};
const PL=[[8,112,4],[2,96,2880],[0,71,1],[12,58,60],[7,44,1500],[14,39,1600],[1,35,22],[9,27,9000],[3,19,8],[13,12,12000]];
export const recordPlay=async()=>{};export const subscribePlayStats=(u,by,next)=>on('stats',()=>next(PL.map(([i,count,min])=>({songId:'s'+i,count,lastPlayedAtMs:T-min*6e4,lastPlayedAt:ts(T-min*6e4)})).sort((a,b)=>by==='count'?b.count-a.count:b.lastPlayedAtMs-a.lastPlayedAtMs)));
export const recordTrendingPlay=async()=>{};export const subscribeTrending=(next)=>on('trend',()=>next([Object.fromEntries(songs.filter(x=>x.isPublic).map(x=>[x.id,x.plays])),null]));
export const saveLastQueue=async()=>{};export const loadLastQueue=async()=>null;
export const isEmailAdmin=async()=>true;let inv=[{code:'QM7K2RTX9HPD',createdBy:'a',createdAt:ts(T),expiresAt:ts(T+4*DAY),maxUses:1,uses:1,note:'Zoya'},{code:'B4WNLC8ET3VA',createdBy:'a',createdAt:ts(T-1),expiresAt:ts(T+4*DAY),maxUses:5,uses:2,note:'College group'}];
export const createInvite=async(a,o)=>{const code='K7PD4MXR2WHT';inv=[{code,createdBy:a,createdAt:ts(Date.now()),expiresAt:ts(Date.now()+o.days*DAY),uses:0,...o},...inv];fire('inv');return code};export const subscribeInvites=(next)=>on('inv',()=>next(inv));export const revokeInvite=async(c)=>{inv=inv.filter(i=>i.code!==c);fire('inv')};export const redeemInvite=async()=>{};
let fr=['asha','meera','rahul','anika','kabir','zoya'].map((n,i)=>({email:n+'@example.com',addedAt:ts(T-i*DAY),note:i&&i<5?NAMES[i]:null,inviteCode:i===5?'QM7K2RTX9HPD':null}));export const subscribeFriends=(next)=>on('fr',()=>next(fr));export const removeFriend=async(e)=>{fr=fr.filter(f=>f.email!==e);fire('fr')};
