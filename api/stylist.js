const crypto=require('node:crypto');
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
const fail=(status,error)=>res.status(status).json({error});
if(req.method!=='POST')return fail(405,'POST required');
const hash=v=>crypto.createHash('sha256').update(String(v)).digest();
if(!process.env.STUDIO_ACCESS_CODE)return fail(503,'Configure STUDIO_ACCESS_CODE in Vercel.');
if(!crypto.timingSafeEqual(hash(req.headers['x-studio-code']||''),hash(process.env.STUDIO_ACCESS_CODE)))return fail(401,'Incorrect studio access code.');
const {image,consent,provider='gemini'}=req.body||{};
if(!consent||typeof image!=='string'||image.length>2500000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image))return fail(400,'Consent and a valid small photo are required.');
if(!['gemini','groq'].includes(provider))return fail(400,'Choose a supported provider.');
const key=(provider==='gemini'?process.env.GEMINI_API_KEY:process.env.GROQ_API_KEY)?.trim();
if(!key)return fail(503,'Configure '+provider.toUpperCase()+'_API_KEY in Vercel Production and redeploy.');
const prompt='Give respectful personal clothing colour suggestions from visible appearance and lighting. Recommend six named colours with six-digit HEX codes and two outfit combinations. Explain uncertainty. Do not infer ethnicity or sensitive traits.';
const [meta,data]=image.split(',');
const gem=provider==='gemini';
try{
const response=await fetch(gem?'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent':'https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',...(gem?{'x-goog-api-key':key}:{Authorization:'Bearer '+key})},body:JSON.stringify(gem?{contents:[{parts:[{text:prompt},{inlineData:{mimeType:meta.slice(5,-7),data}}]}],generationConfig:{maxOutputTokens:2048}}:{model:'qwen/qwen3.8-27b',messages:[{role:'user',content:[{type:'text',text:prompt},{type:'image_url',image_url:{url:image}}]}],max_completion_tokens:2048}),signal:AbortSignal.timeout(25000)});
if(!response.ok){console.warn('Vision provider status',provider,response.status);return fail(response.status===429?429:502,provider+' HTTP '+response.status+'. '+(response.status===429?'Free quota or rate limit reached.':response.status===401||response.status===403?'Check API key and permissions.':response.status===404?'Model unavailable for this account.':'Check provider console and free-tier access.')+' You may explicitly select the other provider.');}
const result=await response.json();const answer=gem?result.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join(''):result.choices?.[0]?.message?.content;
if(!answer?.trim())return fail(502,'No usable response. Try a different photo or provider.');
return res.status(200).json({answer,provider});
}catch(e){return fail(502,e.name==='TimeoutError'?'AI timed out.':'AI network or response error.');}
};