import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes, randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {text,requireText,sector,fbUrl,scoreLead,renderTemplate,queryFor} from './core.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
const dataDir=path.resolve(process.env.KH_DATA_DIR || path.join(root,'data'));
const port=Number(process.env.PORT || 8765);
if(!Number.isInteger(port)||port<1024||port>65535) throw Error('PORT không hợp lệ');
fs.mkdirSync(dataDir,{recursive:true});
const lockFile=path.join(dataDir,'server.lock');
try { const lock=JSON.parse(fs.readFileSync(lockFile,'utf8'));try { process.kill(lock.pid,0);throw Error('Đã có server dùng thư mục dữ liệu này. Mở server hiện có hoặc chọn KH_DATA_DIR khác.'); }catch(e) { if(e.code!=='ESRCH')throw e;fs.unlinkSync(lockFile); } }catch(e) { if(e.code!=='ENOENT')throw e; }
fs.writeFileSync(lockFile,JSON.stringify({pid:process.pid}),{flag:'wx',mode:0o600});
process.on('exit',()=>{try{if(JSON.parse(fs.readFileSync(lockFile,'utf8')).pid===process.pid)fs.unlinkSync(lockFile);}catch{}});
const dbFile=path.join(dataDir,'database.json');
const token=randomBytes(32).toString('hex');
let braveKey=process.env.BRAVE_API_KEY || '';
const initial=()=>({version:1,accounts:[1,2,3].map(n=>({id:randomUUID(),name:`Tài khoản ${n}`,note:'Chưa xác nhận đăng nhập',createdAt:new Date().toISOString()})),groups:[],leads:[],campaigns:[],tasks:[],events:[],templates:[
  {id:randomUUID(),name:'Cho thuê trọ • bài giới thiệu',sector:'rental',kind:'post',body:'Mình có phòng trọ tại {{khu_vuc}}, giá {{gia}}/tháng.\nDiện tích: {{dien_tich}}. Tiện ích: {{tien_ich}}.\nBạn đang tìm phòng có thể liên hệ {{lien_he}} để xem thông tin và hẹn xem phòng.',createdAt:new Date().toISOString()},
  {id:randomUUID(),name:'Cho thuê trọ • trả lời nhu cầu',sector:'rental',kind:'comment',body:'Chào bạn, mình có phòng tại {{khu_vuc}}, giá {{gia}}/tháng. Bạn cần chuyển vào thời gian nào và ngân sách khoảng bao nhiêu để mình kiểm tra phòng phù hợp?',createdAt:new Date().toISOString()},
  {id:randomUUID(),name:'Dịch vụ AI • tư vấn nhu cầu',sector:'ai',kind:'comment',body:'Bạn dự định dùng công cụ AI cho công việc gì? Mình có thể tư vấn gói {{ten_goi}} với phạm vi sử dụng {{pham_vi}} và điều kiện {{dieu_kien}}. Thông tin liên hệ: {{lien_he}}.',createdAt:new Date().toISOString()}
]});
let db;
try { db=JSON.parse(fs.readFileSync(dbFile,'utf8')); if(db.version!==1||!['accounts','groups','leads','templates','campaigns','tasks','events'].every(k=>Array.isArray(db[k]))) throw Error('Sai cấu trúc dữ liệu'); }
catch(e) { if(e.code!=='ENOENT') throw Error('Không đọc được dữ liệu. Giữ nguyên database.json và kiểm tra bản sao lưu. '+e.message); db=initial(); save(); }
function save() { const temp=dbFile+'.tmp'; fs.writeFileSync(temp,JSON.stringify(db,null,2),{mode:0o600}); fs.renameSync(temp,dbFile); }
function event(message) { db.events.unshift({id:randomUUID(),message,at:new Date().toISOString()}); db.events=db.events.slice(0,300); }
const now=()=>new Date().toISOString();
function find(collection,id) { const x=db[collection].find(x=>x.id===id); if(!x) throw Error('Không tìm thấy dữ liệu.'); return x; }
function browserPath() { return [process.env.KH_BROWSER,'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].filter(Boolean).find(p=>fs.existsSync(p)); }
async function openAccount(accountId,url) {
  const a=find('accounts',accountId); const exe=browserPath(); if(!exe) throw Error('Không tìm thấy Chrome/Edge. Đặt biến KH_BROWSER tới file trình duyệt.');
  await new Promise((resolve,reject)=> { const proc=spawn(exe,[`--user-data-dir=${path.join(dataDir,'profiles',a.id)}`,'--no-first-run','--new-window',url],{detached:true,stdio:'ignore'}); proc.once('error',()=>reject(Error('Không mở được trình duyệt.'))); proc.once('spawn',()=>{proc.unref();resolve();}); });
  event(`Đã yêu cầu mở trình duyệt: ${a.name}. Chưa xác minh trạng thái Facebook.`);
}
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
async function body(req) { let data='';for await(const chunk of req){data+=chunk;if(Buffer.byteLength(data)>2_000_000)throw Error('Dữ liệu tối đa 2 MB.');}try{return JSON.parse(data||'{}');}catch{throw Error('JSON không hợp lệ.');} }
function addGroup(input) {
  const url=fbUrl(input.url,true); const existing=db.groups.find(x=>x.url===url); if(existing)return {item:existing,duplicate:true};
  const item={id:randomUUID(),name:requireText(input.name,'tên nhóm',300),url,sector:sector(input.sector),area:text(input.area,200),rules:text(input.rules,3000),status:'candidate',source:text(input.source,100)||'Nhập thủ công',createdAt:now()};db.groups.unshift(item);return {item,duplicate:false};
}
function addLead(input) {
  const url=fbUrl(input.url);const existing=db.leads.find(x=>x.url===url);if(existing)return {item:existing,duplicate:true};
  const content=requireText(input.body,'nội dung nhu cầu');const keywords=text(input.keywords,1000);
  const item={id:randomUUID(),name:text(input.name,200)||'Chưa có tên',url,body:content,sector:sector(input.sector),keywords,analysis:scoreLead(content,keywords),stage:'new',note:'',source:text(input.source,100)||'Nhập thủ công',capturedAt:now()};db.leads.unshift(item);return {item,duplicate:false};
}
async function api(req,res,url) {
  const route=url.pathname; const method=req.method;
  if(route==='/api/session'&&method==='GET') {
    if(req.headers.origin && ![`http://127.0.0.1:${port}`,`http://localhost:${port}`].includes(req.headers.origin))return json(res,403,{error:'Không được phép.'});
    return json(res,200,{token});
  }
  if(req.headers['x-kh-token']!==token)return json(res,403,{error:'Phiên không hợp lệ. Tải lại trang hoặc ghép lại tiện ích.'});
  if(route==='/api/state'&&method==='GET')return json(res,200,{...db,capabilities:{browser:!!browserPath(),brave:!!braveKey,facebook:'assisted',port}});
  if(route==='/api/export'&&method==='GET') { res.setHeader('Content-Disposition','attachment; filename="khach-hang-backup.json"');return json(res,200,{...db,exportedAt:now(),note:'Không chứa phiên Facebook, mật khẩu hay API key.'}); }
  if(method!=='POST')return json(res,404,{error:'Không tìm thấy chức năng.'});
  const b=await body(req);
  if(route==='/api/accounts/save') { const a=find('accounts',b.id);a.name=requireText(b.name,'tên tài khoản',100);a.note=text(b.note,500);event('Đã cập nhật nhãn tài khoản.'); }
  else if(route==='/api/accounts/open') { await openAccount(b.id,'https://www.facebook.com/'); }
  else if(route==='/api/search/open') {
    const q=requireText(b.keywords,'từ khóa',200);const area=text(b.area,100);
    const target=b.engine==='facebook'?`https://www.facebook.com/search/groups/?q=${encodeURIComponent(q+' '+area)}`:`https://www.google.com/search?q=${encodeURIComponent(queryFor(q,area))}`;
    await openAccount(b.accountId,target);
  }
  else if(route==='/api/groups/add') { const result=addGroup(b);if(!result.duplicate)event('Đã thêm nhóm ứng viên.');save();return json(res,200,result); }
  else if(route==='/api/groups/update') { const g=find('groups',b.id);if(!['candidate','joined','pending','rejected'].includes(b.status))throw Error('Trạng thái nhóm không hợp lệ.');g.status=b.status;g.rules=text(b.rules,3000);g.area=text(b.area,200); }
  else if(route==='/api/groups/delete') { const g=find('groups',b.id);if(db.tasks.some(t=>t.groupId===g.id&&t.status==='pending'))throw Error('Nhóm đang có tác vụ chờ. Bỏ qua các tác vụ đó trước.');db.groups=db.groups.filter(x=>x.id!==b.id); }
  else if(route==='/api/templates/save') {
    const value={name:requireText(b.name,'tên nội dung',200),body:requireText(b.body,'nội dung'),sector:sector(b.sector),kind:b.kind==='comment'?'comment':'post'};
    if(b.id)Object.assign(find('templates',b.id),value);else db.templates.unshift({...value,id:randomUUID(),createdAt:now()});
    event('Đã lưu nội dung.');
  }
  else if(route==='/api/templates/delete') { find('templates',b.id);db.templates=db.templates.filter(x=>x.id!==b.id); }
  else if(route==='/api/leads/add') { const result=addLead(b);if(!result.duplicate)event('Đã lưu nhu cầu khách hàng.');save();return json(res,200,result); }
  else if(route==='/api/leads/update') { const l=find('leads',b.id);if(!['new','contacted','qualified','won','lost'].includes(b.stage))throw Error('Trạng thái khách không hợp lệ.');l.stage=b.stage;l.note=text(b.note,5000); }
  else if(route==='/api/leads/delete') { find('leads',b.id);db.leads=db.leads.filter(x=>x.id!==b.id); }
  else if(route==='/api/campaigns/create') {
    const name=requireText(b.name,'tên chiến dịch',200);const account=find('accounts',b.accountId);const tpl=find('templates',b.templateId);
    if(!Array.isArray(b.targetIds)||!b.targetIds.length||b.targetIds.length>50)throw Error('Chọn từ 1 đến 50 đích.');
    const variables=b.variables && typeof b.variables==='object'&&!Array.isArray(b.variables)?b.variables:{};
    const content=renderTemplate(tpl.body,variables);if(/\{\{[^{}]+\}\}/.test(content))throw Error('Điền đầy đủ các biến trong nội dung trước khi tạo hàng đợi.');
    const start=new Date(b.startAt);if(!Number.isFinite(start.getTime()))throw Error('Thời gian bắt đầu không hợp lệ.');
    const spacing=Number(b.spacingMinutes);if(!Number.isFinite(spacing)||spacing<1||spacing>1440)throw Error('Khoảng cách phải từ 1 đến 1440 phút.');
    const targets=[...new Set(b.targetIds)].map(id=>find(tpl.kind==='post'?'groups':'leads',id));
    for(const t of targets) {if(t.sector!==tpl.sector)throw Error('Dịch vụ của nội dung và đích phải giống nhau.');if(tpl.kind==='post'&&t.status!=='joined')throw Error('Chỉ tạo bài đăng cho nhóm bạn đã đánh dấu tham gia.');}
    const novel=targets.filter(t=>!db.tasks.some(x=>x.targetUrl===t.url&&x.content===content&&x.status!=='skipped'));
    if(!novel.length)throw Error('Các đích đã có cùng nội dung trong hàng đợi hoặc lịch sử.');
    const campaign={id:randomUUID(),name,accountId:account.id,templateId:tpl.id,sector:tpl.sector,kind:tpl.kind,createdAt:now(),status:'active'};
    db.campaigns.unshift(campaign);
    novel.forEach((t,i)=>db.tasks.push({id:randomUUID(),campaignId:campaign.id,accountId:account.id,groupId:tpl.kind==='post'?t.id:null,leadId:tpl.kind==='comment'?t.id:null,targetName:t.name,targetUrl:t.url,content,kind:tpl.kind,status:'pending',scheduledAt:new Date(start.getTime()+i*spacing*60000).toISOString(),createdAt:now()}));
    event(`Đã chuẩn bị ${novel.length} tác vụ cho ${name}; chưa gửi lên Facebook.`);save();return json(res,200,{ok:true,count:novel.length,duplicates:targets.length-novel.length});
  }
  else if(route==='/api/tasks/open') { const t=find('tasks',b.id);if(find('campaigns',t.campaignId).status!=='active')throw Error('Chiến dịch đang dừng.');if(t.status!=='pending')throw Error('Tác vụ không còn chờ.');await openAccount(t.accountId,t.targetUrl);t.openedAt=now(); }
  else if(route==='/api/tasks/update') {
    const t=find('tasks',b.id);if(!['reported_done','skipped','pending'].includes(b.status))throw Error('Trạng thái không hợp lệ.');
    if(b.status==='reported_done') { t.evidenceUrl=fbUrl(b.evidenceUrl);t.completedAt=now();event('Người dùng xác nhận đã thực hiện; chưa được Facebook xác minh.'); }
    t.status=b.status;
    if(b.status==='pending') {delete t.evidenceUrl;delete t.completedAt;}
  }
  else if(route==='/api/campaigns/toggle') { const c=find('campaigns',b.id);c.status=c.status==='active'?'paused':'active';event(`Chiến dịch ${c.name}: ${c.status==='active'?'tiếp tục':'tạm dừng'}.`); }
  else if(route==='/api/stop') { db.campaigns.forEach(c=>c.status='paused');event('Đã dừng toàn bộ hàng đợi trong công cụ.'); }
  else if(route==='/api/shutdown') { event('Đã yêu cầu tắt server local.');save();json(res,200,{ok:true});server.close();server.closeIdleConnections();return; }
  else if(route==='/api/settings/key') { braveKey=text(b.key,500);return json(res,200,{ok:true,message:'Khóa chỉ lưu trong RAM của tiến trình, mất khi khởi động lại.'}); }
  else if(route==='/api/research') {
    if(!braveKey)throw Error('Chưa kết nối Brave Search API. Mở Cài đặt hoặc dùng tìm Google/Facebook.');
    const q=queryFor(requireText(b.keywords,'từ khóa',200),b.area);const s=sector(b.sector);
    const apiUrl=new URL('https://api.search.brave.com/res/v1/web/search');apiUrl.search=new URLSearchParams({q,count:'20',text_decorations:'false'}).toString();
    let response;try{response=await fetch(apiUrl,{headers:{'X-Subscription-Token':braveKey,Accept:'application/json'},signal:AbortSignal.timeout(20000)});}catch{throw Error('Không kết nối được Brave Search. Kiểm tra mạng và thử lại.');}
    if(!response.ok)throw Error(`Brave Search trả lỗi ${response.status}. Kiểm tra khóa, hạn mức và gói API.`);
    const data=await response.json();const results=(data.web?.results||[]).flatMap(r=>{try{const url=fbUrl(r.url,true);return [{name:text(r.title,300),url,description:text(r.description,2000),sector:s,source:'Brave Search • chỉ mục web'}];}catch{return [];}});
    const unique=[...new Map(results.map(x=>[x.url,x])).values()];event(`Tìm kiếm web trả về ${unique.length} nhóm ứng viên; chưa xác minh hoạt động.`);save();return json(res,200,{results:unique,query:q,searchedAt:now()});
  }
  else if(route==='/api/capture') {
    if(!Array.isArray(b.items)||b.items.length>100)throw Error('Tối đa 100 mục mỗi lần.');
    const s=sector(b.sector);let added=0,duplicates=0;const errors=[];
    for(const [i,item]of b.items.entries())try{const r=b.kind==='groups'?addGroup({...item,sector:s,source:'Tiện ích • trang đang mở'}):addLead({...item,sector:s,keywords:text(b.keywords,1000),source:'Tiện ích • phần bài đang hiển thị'});r.duplicate?duplicates++:added++;}catch(e){errors.push({index:i+1,error:e.message});}
    event(`Nhận từ tiện ích: ${added} mới, ${duplicates} trùng, ${errors.length} lỗi.`);save();return json(res,200,{added,duplicates,errors});
  }
  else return json(res,404,{error:'Không tìm thấy chức năng.'});
  save();return json(res,200,{ok:true});
}
const server=http.createServer(async(req,res)=>{
  const host=req.headers.host;
  if(![`127.0.0.1:${port}`,`localhost:${port}`].includes(host))return json(res,403,{error:'Chỉ hỗ trợ localhost.'});
  const origin=req.headers.origin;
  const ownOrigin=[`http://127.0.0.1:${port}`,`http://localhost:${port}`].includes(origin);
  const extensionOrigin=/^chrome-extension:\/\/[a-p]{32}$/.test(origin||'');
  if(origin&&!ownOrigin&&!extensionOrigin)return json(res,403,{error:'Nguồn truy cập không được phép.'});
  if(extensionOrigin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','Content-Type, X-KH-Token');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');}
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  const url=new URL(req.url,`http://127.0.0.1:${port}`);
  try{
    if(url.pathname.startsWith('/api/'))return await api(req,res,url);
    if(req.method!=='GET'){res.writeHead(405);return res.end();}
    const files={'/':'index.html','/app.js':'app.js','/style.css':'style.css'};const file=files[url.pathname];
    if(!file){res.writeHead(404);return res.end('Not found');}
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8');res.end(fs.readFileSync(path.join(root,'public',file)));
  }catch(e){json(res,400,{error:e.message||'Không thực hiện được.'});}
});
server.listen(port,'127.0.0.1',()=>console.log(`Khach Hang Local: http://127.0.0.1:${port}`));
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?`Cổng ${port} đang được dùng. Mở URL hiện có hoặc đặt biến PORT khác.`:e.message);process.exitCode=1;});
