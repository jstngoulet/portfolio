'use strict';
const byId=id=>document.getElementById(id);
function renderCrew(s){
  if(!s||typeof s!=='object')return;
  if(s.welcome){
    byId('game').hidden=true;byId('welcome').hidden=false;
    byId('title').textContent='';
    byId('qr').removeAttribute('src');
    byId('board').replaceChildren();byId('word').replaceChildren();byId('clue').textContent='';
    for(const field of ['solved','active'])byId(field).textContent=Number.isInteger(s[field])?s[field]:'—';
    return;
  }
  const {width:w,height:h,selected,letters,cursor}=s;
  if(![w,h].every(n=>Number.isInteger(n)&&n>=1&&n<=25)||!Array.isArray(letters)||letters.length!==w*h||
    !Array.isArray(selected)||!selected.length||selected.length>25||!selected.every(i=>Number.isInteger(i)&&i>=0&&i<letters.length)||
    !letters.every(v=>typeof v==='string'&&v.length<=8))return;
  byId('welcome').hidden=true;byId('game').hidden=false;
  byId('title').textContent=s.title;
  byId('label').textContent=s.label+(Number.isFinite(s.seconds)?' · '+s.seconds+'s':'');
  const clue=byId('clue');
  clue.textContent=s.clue;
  let size=3.3;
  clue.style.fontSize=size+'vw';
  while(size>1.25&&clue.parentNode.scrollHeight>clue.parentNode.clientHeight){size-=.1;clue.style.fontSize=size+'vw'}
  const board=byId('board'),word=byId('word');
  board.replaceChildren();word.replaceChildren();
  const side=Math.min(37,39*w/h);
  board.style.width=side+'vw';board.style.setProperty('--ratio',w+'/'+h);
  board.style.gridTemplateColumns='repeat('+w+',1fr)';
  board.style.gridTemplateRows='repeat('+h+',1fr)';
  board.style.setProperty('--size',Math.min(3,side/w*.63)+'vw');
  const letter=Math.min(5.8,48/selected.length-.36);
  word.style.setProperty('--side',letter+'vw');word.style.setProperty('--size',letter*.68+'vw');
  function tile(i){
    const cell=document.createElement('i');
    cell.textContent=letters[i]==='#'?'':letters[i];
    cell.className=letters[i]==='#'?'block':cursor===i?'cursor':selected.includes(i)?'selected':'';
    const peer=Array.isArray(s.cursors)&&s.cursors.find(p=>p&&p.index===i);
    if(peer&&/^#[a-f0-9]{6}$/i.test(peer.color))cell.style.boxShadow='inset 0 0 0 .22vw '+peer.color;
    return cell;
  }
  letters.forEach((_,i)=>board.append(tile(i)));
  selected.forEach(i=>word.append(tile(i)));
  const qr=byId('qr');
  qr.hidden=typeof s.qr!=='string'||!/^iVBOR[A-Za-z0-9+/=]+$/.test(s.qr);
  if(!qr.hidden)qr.src='data:image/png;base64,'+s.qr;
  else qr.removeAttribute('src');
  byId('join').textContent=qr.hidden?'Invite friends from Crew':'Scan to join · '+s.method;
  byId('players').textContent=s.players+(s.players===1?' player':' players')+' · '+Math.round(100*letters.filter(x=>x&&x!=='#').length/letters.filter(x=>x!=='#').length)+'% filled';
}
