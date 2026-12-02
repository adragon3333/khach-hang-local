import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {fbUrl,scoreLead,renderTemplate} from '../core.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));

test('Liên kết chỉ chấp nhận Facebook HTTPS, chuẩn hóa và giữ ID bài',()=>{
  assert.equal(fbUrl('https://m.facebook.com/groups/tro/posts/123/?ref=share'),'https://www.facebook.com/groups/tro/posts/123');
  assert.equal(fbUrl('https://www.facebook.com/story.php?story_fbid=2&id=1&ref=3'),'https://www.facebook.com/story.php?story_fbid=2&id=1');
  assert.equal(fbUrl('https://www.facebook.com/groups/tro/posts/123',true),'https://www.facebook.com/groups/tro');
  for(const u of ['javascript:alert(1)','https://facebook.com.evil.test/groups/x','http://facebook.com/groups/x','https://x@facebook.com/groups/x','https://facebook.com:444/groups/x']) assert.throws(()=>fbUrl(u));
  assert.throws(()=>fbUrl('https://www.facebook.com/groups/search',true));
  assert.throws(()=>fbUrl('https://www.facebook.com/groups/tro'));
});
test('Điểm nhu cầu giải thích được và không tự điền biến bị thiếu',()=>{
  const result=scoreLead('Mình cần thuê phòng, ngân sách 3 triệu','phòng, cần thuê');
  assert.equal(result.score,70);assert.deepEqual(result.matched,['phong','can thue']);assert.equal(scoreLead('Xin chào','').score,0);
  assert.equal(renderTemplate('Phòng {{ khu_vuc }} giá {{gia}}',{khu_vuc:'Thủ Đức'}),'Phòng Thủ Đức giá {{gia}}');
});
test('Luồng local: xác thực, chống trùng, dữ liệu bền vững và trạng thái không giả kết quả Facebook',async t=>{
  const dir=mkdtempSync(path.join(os.tmpdir(),'khlocal-'));let child;
  async function start(){child=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:'18765',KH_DATA_DIR:dir,BRAVE_API_KEY:''},windowsHide:true,stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Server timeout')),8000);child.stdout.once('data',()=>{clearTimeout(timeout);resolve();});child.once('error',reject);child.once('exit',code=>{clearTimeout(timeout);reject(Error('Server exit '+code));});});}
  async function stop(){if(child&&!child.killed&&child.exitCode===null){child.kill();await new Promise(r=>child.once('exit',r));}}
  t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true});});await start();
  const base='http://127.0.0.1:18765';let token=(await(await fetch(base+'/api/session')).json()).token;
  const request=async(p,data,headers={})=>{const r=await fetch(base+'/api/'+p,{method:data===undefined?'GET':'POST',headers:{'X-KH-Token':token,...(data===undefined?{}:{'Content-Type':'application/json'}),...headers},...(data===undefined?{}:{body:JSON.stringify(data)})});return {status:r.status,data:await r.json()};};
  assert.equal((await request('state',undefined,{'X-KH-Token':'wrong'})).status,403);
  assert.equal((await request('state',undefined,{Origin:'https://evil.example'})).status,403);
  assert.equal((await fetch(base+'/api/session',{headers:{Origin:'chrome-extension://'+('a'.repeat(32))}})).status,403);
  let state=(await request('state')).data;assert.equal(state.accounts.length,3);assert.equal(state.leads.length,0);
  const group=(await request('groups/add',{name:'Nhóm thử nghiệm',url:'https://facebook.com/groups/test?ref=x',sector:'rental'})).data.item;
  const duplicate=(await request('groups/add',{name:'Nhóm trùng',url:'https://m.facebook.com/groups/test/',sector:'rental'})).data;assert.equal(duplicate.duplicate,true);
  const template=state.templates.find(x=>x.kind==='post');
  const campaign={name:'Kiểm thử',accountId:state.accounts[0].id,templateId:template.id,targetIds:[group.id],startAt:new Date().toISOString(),spacingMinutes:5,variables:{khu_vuc:'Khu thử',gia:'3 triệu',dien_tich:'20m2',tien_ich:'Chỗ xe',lien_he:'Liên hệ thử'}};
  assert.equal((await request('campaigns/create',campaign)).status,400,'Nhóm chưa tham gia phải bị chặn');
  await request('groups/update',{id:group.id,status:'joined',rules:'Đã đọc nội quy'});
  const missing={...campaign,variables:{}};assert.equal((await request('campaigns/create',missing)).status,400);
  const created=await request('campaigns/create',campaign);assert.equal(created.status,200);assert.equal(created.data.count,1);
  assert.equal((await request('campaigns/create',campaign)).status,400,'Không tạo trùng nội dung cùng đích');
  assert.equal((await request('groups/delete',{id:group.id})).status,400,'Không xóa nhóm còn tác vụ');
  state=(await request('state')).data;assert.equal(state.tasks[0].status,'pending');assert.equal(state.tasks[0].evidenceUrl,undefined);
  const task=state.tasks[0];assert.equal((await request('tasks/update',{id:task.id,status:'reported_done',evidenceUrl:''})).status,400);
  assert.equal((await request('tasks/update',{id:task.id,status:'reported_done',evidenceUrl:'https://www.facebook.com/groups/test/posts/123'})).status,200);
  const lead=(await request('leads/add',{name:'Khách thử',url:'https://www.facebook.com/groups/test/posts/456',body:'Mình cần thuê phòng, ngân sách 3 triệu',sector:'rental',keywords:'phòng'})).data.item;
  assert.equal(lead.analysis.score,55);
  const leadDup=(await request('leads/add',{name:'Khách thử',url:lead.url+'?ref=share',body:'Nội dung khác',sector:'rental'})).data;assert.equal(leadDup.duplicate,true);
  assert.equal((await request('research',{keywords:'phòng trọ',sector:'rental'})).status,400,'Không giả kết quả khi chưa có API key');
  await request('stop',{});state=(await request('state')).data;assert.equal(state.campaigns[0].status,'paused');assert.equal(state.tasks[0].status,'reported_done');
  const backup=(await request('export')).data;assert.equal(backup.accounts.length,3);assert.equal(backup.token,undefined);assert.equal(backup.braveKey,undefined);
  const disk=JSON.parse(readFileSync(path.join(dir,'database.json'),'utf8'));assert.equal(disk.leads.length,1);
  await stop();await start();const next=(await(await fetch(base+'/api/session')).json()).token;assert.notEqual(next,token);token=next;
  state=(await request('state')).data;assert.equal(state.tasks[0].status,'reported_done');assert.equal(state.leads[0].id,lead.id);
  await request('tasks/update',{id:task.id,status:'pending'});state=(await request('state')).data;assert.equal(state.tasks[0].evidenceUrl,undefined);
  const capture=await request('capture',{kind:'groups',sector:'rental',items:[{name:'Nhóm từ tiện ích',url:'https://facebook.com/groups/capture-test'},{name:'Sai nguồn',url:'https://evil.example/groups/test'}]},{Origin:'chrome-extension://'+('a'.repeat(32))});
  assert.equal(capture.data.added,1);assert.equal(capture.data.errors.length,1);
  const exit=new Promise(r=>child.once('exit',r));assert.equal((await request('shutdown',{})).status,200);await exit;
});
