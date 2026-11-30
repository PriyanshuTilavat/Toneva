const pages=['home','tryon','colours','style','wardrobe'];
const names={home:'HOME',tryon:'VIRTUAL TRY-ON',colours:'COLOUR STUDIO',style:'STYLE IDEAS',wardrobe:'MY WARDROBE'};
const toastEl=document.getElementById('toast');
let toastTimer;
function toast(msg){toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2600)}
function go(page){if(!pages.includes(page))return;document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));document.getElementById('crumb').textContent='YOUR STUDIO / '+names[page];window.scrollTo({top:0,behavior:'smooth'})}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));

let personUrl=null,garmentUrl=null;
function setupUpload(inputId,imgId,setter){const input=document.getElementById(inputId),img=document.getElementById(imgId);input.addEventListener('change',()=>{const f=input.files?.[0];if(!f)return;if(!f.type.startsWith('image/')){toast('Please choose an image file.');return}if(f.size>10*1024*1024){toast('Choose an image smaller than 10 MB.');input.value='';return}const url=URL.createObjectURL(f);setter(url);img.src=url;img.hidden=false;img.parentElement.classList.add('has-image');})}
setupUpload('person-file','person-preview',v=>personUrl=v);
setupUpload('garment-file','garment-preview',v=>garmentUrl=v);
// Use a same-origin /api reverse proxy in production; local dev uses the API on port 3000.
const API_BASE=location.hostname==='localhost'||location.hostname==='127.0.0.1'?'http://localhost:3000':'';
const previewBtn=document.getElementById('preview-btn');
const consent=document.getElementById('ai-consent');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function readImage(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Could not read image'));reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file)})}
async function api(path,payload){const response=await fetch(API_BASE+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'AI service unavailable');return data}
previewBtn.addEventListener('click',async()=>{
  const person=document.getElementById('person-file').files?.[0],garment=document.getElementById('garment-file').files?.[0];
  if(!person||!garment){toast('Please upload both photos first.');return}
  if(!consent.checked){toast('Please consent to sending these images for AI processing.');return}
  previewBtn.disabled=true;previewBtn.textContent='Generating AI try-on…';
  const caption=document.getElementById('preview-caption-sub');
  try{
    const [personData,garmentData]=await Promise.all([readImage(person),readImage(garment)]);
    let prediction=await api('/api/tryon',{person:personData,garment:garmentData});
    for(let attempt=0;attempt<30&&['starting','processing'].includes(prediction.status);attempt++){
      await sleep(2000);prediction=await api('/api/tryon/status',{id:prediction.id});
    }
    if(prediction.status!=='succeeded'||!prediction.image)throw new Error(prediction.status==='failed'?'AI try-on could not complete':'AI try-on timed out');
    const board=document.getElementById('lookboard');board.replaceChildren();
    const img=document.createElement('img');img.src=prediction.image;img.alt='AI-generated virtual outfit try-on';img.referrerPolicy='no-referrer';board.appendChild(img);
    document.getElementById('preview-caption-title').textContent='Your AI try-on is ready.';
    caption.textContent='AI-generated preview: the result may not perfectly reflect real garment fit.';
    toast('Your AI try-on is ready.');
  }catch(error){caption.textContent=error.message;toast(error.message)}
  finally{previewBtn.disabled=false;previewBtn.textContent='Generate AI try-on ↗'}
});

const palettes={
 warm:{name:'Warm & grounded',desc:'Soft warmth, golden neutrals and rich accents.',colors:[['Oat','#E7D5B8'],['Honey','#C99B50'],['Terracotta','#B96D4E'],['Cocoa','#72523D']],combos:[['Soft everyday',['#E7D5B8','#C99B50','#72523D']],['Warm contrast',['#B96D4E','#F4EBDD','#34312B']],['Golden hour',['#C99B50','#8D6848','#E7D5B8']]]},
 cool:{name:'Cool & calm',desc:'Balanced blues, soft greys and gentle contrast.',colors:[['Mist','#C9D7D9'],['Slate','#728B9A'],['Deep blue','#354B68'],['Silver','#B8B9BC']],combos:[['Quiet blue',['#C9D7D9','#728B9A','#354B68']],['Soft contrast',['#B8B9BC','#354B68','#F4EBDD']],['Coastal',['#728B9A','#E4E0D5','#354B68']]]},
 earth:{name:'Earth & natural',desc:'Grounded greens, clay tones and organic neutrals.',colors:[['Sage','#9AA58B'],['Olive','#656C45'],['Clay','#B8785C'],['Sand','#DCC8A8']],combos:[['Forest walk',['#656C45','#DCC8A8','#72523D']],['Natural layers',['#9AA58B','#B8785C','#F4EBDD']],['Earth notes',['#B8785C','#656C45','#DCC8A8']]]},
 bold:{name:'Bold & expressive',desc:'Confident accents balanced with timeless basics.',colors:[['Berry','#934B5A'],['Cobalt','#3D5D9A'],['Amber','#D5A33E'],['Ink','#262626']],combos:[['Colour pop',['#3D5D9A','#F4EBDD','#D5A33E']],['Rich tones',['#934B5A','#262626','#D5A33E']],['Modern mix',['#3D5D9A','#934B5A','#F4EBDD']]]}
};
function renderPalette(key){const p=palettes[key];document.getElementById('palette-name').textContent=p.name;document.getElementById('palette-desc').textContent=p.desc;document.getElementById('palette-swatches').innerHTML=p.colors.map(c=>`<div class="swatch" style="background:${c[1]}"><small>${c[0]}</small></div>`).join('');document.getElementById('colour-combos').innerHTML=p.combos.map(c=>`<div class="combo"><b>${c[0]}</b><div class="combo-colours">${c[1].map(x=>`<i style="background:${x}"></i>`).join('')}</div></div>`).join('')}
renderPalette('warm');
document.querySelectorAll('[data-palette]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-palette]').forEach(x=>x.classList.toggle('selected',x===b));renderPalette(b.dataset.palette)}));

const looks=[
 {name:'Everyday minimal',type:'everyday',desc:'Relaxed shirt, straight-leg trousers and clean sneakers.',tag:'EASY EVERYDAY',bg:'linear-gradient(135deg,#b9a78e,#e5d7c1)'},
 {name:'Smart casual',type:'smart',desc:'Textured overshirt, simple tee and tailored trousers.',tag:'POLISHED COMFORT',bg:'linear-gradient(135deg,#48534c,#a4a18b)'},
 {name:'Weekend layers',type:'layered',desc:'Light jacket, comfortable basics and simple accessories.',tag:'LAYER YOUR WAY',bg:'linear-gradient(135deg,#7d7770,#c5ad8c)'},
 {name:'Monochrome mood',type:'smart',desc:'Build a look with different shades of one colour.',tag:'TONAL STYLE',bg:'linear-gradient(135deg,#242424,#8d8982)'},
 {name:'Soft neutrals',type:'everyday',desc:'Cream, sand and warm brown for an easy combination.',tag:'NEUTRAL NOTES',bg:'linear-gradient(135deg,#d8c5a9,#947a60)'},
 {name:'Creative contrast',type:'layered',desc:'Mix one expressive accent with calm everyday pieces.',tag:'MAKE A STATEMENT',bg:'linear-gradient(135deg,#8d4e4d,#c99b50)'}
];
function renderLooks(filter='all'){document.getElementById('looks-grid').innerHTML=looks.filter(x=>filter==='all'||x.type===filter).map((x,i)=>`<article class="look-card"><div class="look-art" style="background:${x.bg}"><span>✳</span><small>${x.tag}</small></div><div class="look-info"><b>${x.name}</b><p>${x.desc}</p><button data-save-look="${looks.indexOf(x)}">＋ SAVE TO WARDROBE</button></div></article>`).join('');document.querySelectorAll('[data-save-look]').forEach(b=>b.addEventListener('click',()=>{const x=looks[+b.dataset.saveLook];toast(`${x.name} saved as an outfit idea.`)}))}
renderLooks();
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('selected',x===b));renderLooks(b.dataset.filter)}));

const wardrobeItems=[];
const wardrobeInput=document.getElementById('wardrobe-file');
wardrobeInput.addEventListener('change',()=>{const f=wardrobeInput.files?.[0];if(!f)return;if(!f.type.startsWith('image/')){toast('Please choose an image.');return}if(f.size>10*1024*1024){toast('Choose an image smaller than 10 MB.');return}wardrobeItems.push({url:URL.createObjectURL(f),name:f.name});renderWardrobe();wardrobeInput.value=''});
function renderWardrobe(){const grid=document.getElementById('wardrobe-grid');if(!wardrobeItems.length){grid.innerHTML='<div class="empty-state"><span>▤</span><b>Your wardrobe is waiting</b><small>Add a clothing photo to start your collection.</small></div>';return}grid.innerHTML=wardrobeItems.map((x,i)=>`<div class="wardrobe-item"><img src="${x.url}" alt="Wardrobe item"><div style="font-size:10px;margin-top:7px;overflow-wrap:anywhere">${x.name}</div><button data-remove="${i}">REMOVE</button></div>`).join('');grid.querySelectorAll('[data-remove]').forEach(b=>b.addEventListener('click',()=>{URL.revokeObjectURL(wardrobeItems[+b.dataset.remove].url);wardrobeItems.splice(+b.dataset.remove,1);renderWardrobe()}))}
renderWardrobe();
if('serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
