const main=document.querySelector('main');
const admin=document.body.dataset.page==='admin';
let uid,room, busy=false;
function check(r){if(r.error)throw r.error;return r.data}
function status(t){document.querySelector('#chat-status').textContent=t}
async function boot(){
 main.innerHTML='<h1>1:1 <span class="gold">상담</span></h1><p id="chat-status" role="status"></p><div id="rooms" class="toolbar"></div><section class="card"><div id="messages" style="height:360px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere"></div><form id="send"><label>메시지<textarea required maxlength="2000" name="body" placeholder="문의 내용을 입력하세요"></textarea></label><button>전송</button></form></section><p>비밀번호, 결제정보 등 민감한 정보는 보내지 마세요. 비회원 상담은 같은 브라우저에서 이어갈 수 있습니다.</p>';
 document.querySelector('#send').hidden=true;
 let session=check(await db.auth.getSession()).session;
 if(admin){if(!session||check(await db.rpc('is_admin'))!==true){location.href='admin.html';return}}
 else {if(!session)session=check(await db.auth.signInAnonymously()).session; if(check(await db.rpc('is_admin'))===true){status('관리자 계정입니다. 고객 테스트는 시크릿 창에서 진행하세요.');return}}
 uid=session.user.id;
 if(!admin){let r=check(await db.from('pubao_chat_rooms').select('id').eq('owner_id',uid).maybeSingle());if(!r){let result=await db.from('pubao_chat_rooms').insert({owner_id:uid}).select('id').single();if(result.error?.code==='23505')r=check(await db.from('pubao_chat_rooms').select('id').eq('owner_id',uid).single());else r=check(result)}room=r.id;document.querySelector('#send').hidden=false}
 document.querySelector('#send').onsubmit=async e=>{e.preventDefault();if(!room||busy)return;const f=e.target,b=f.querySelector('button'),body=f.elements.body.value.trim();if(!body)return;busy=true;b.disabled=true;try{check(await db.from('pubao_chat_messages').insert({room_id:room,body}));f.reset();await refresh()}catch(e){status(e.message)}finally{busy=false;b.disabled=false}};
 await refresh();setInterval(()=>{if(!document.hidden)refresh().catch(e=>status(e.message))},3000);
}
let refreshing=false;
async function refresh(){if(refreshing)return;refreshing=true;try{
 if(admin){const rooms=check(await db.from('pubao_chat_rooms').select('id,created_at').order('created_at',{ascending:false}));const list=document.querySelector('#rooms');list.replaceChildren();for(const r of rooms){const b=document.createElement('button');b.textContent='고객 '+r.id.slice(0,8);b.className=room===r.id?'':'outline';b.onclick=()=>{room=r.id;document.querySelector('#messages').replaceChildren();document.querySelector('#send').hidden=false;refresh().catch(e=>status(e.message))};list.append(b)}if(!room){status('상담 목록에서 고객을 선택하세요.');return}}
 const current=room;const rows=check(await db.from('pubao_chat_messages').select('id,sender_id,body,created_at').eq('room_id',current).order('id',{ascending:false}).limit(200)).reverse();if(current!==room)return;
 const el=document.querySelector('#messages');const bottom=el.scrollHeight-el.scrollTop-el.clientHeight<70;el.replaceChildren();for(const r of rows){const p=document.createElement('p');p.style.textAlign=r.sender_id===uid?'right':'left';p.textContent=(r.sender_id===uid?'나':admin?'고객':'관리자')+' · '+new Date(r.created_at).toLocaleString('ko-KR')+'\n'+r.body;el.append(p)}if(bottom)el.scrollTop=el.scrollHeight;status('상담 연결됨 · 3초마다 갱신');
 }finally{refreshing=false}}
boot().catch(e=>{if(document.querySelector('#chat-status'))status('연결 오류: '+e.message);else main.textContent=e.message});
