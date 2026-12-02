const $=s=>document.querySelector(s);let found=[],scanConfig;
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
chrome.storage.session.get(['server','token']).then(v=>{if(v.server)$('#server').value=v.server;if(v.token)$('#token').value=v.token;});
function address(){const url=new URL($('#server').value);if(url.protocol!=='http:'||url.hostname!=='127.0.0.1'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Server phải là http://127.0.0.1:cổng');return url.origin;}
$('#scan').addEventListener('click',async()=>{
  $('#scan').disabled=true;$('#save').hidden=true;$('#preview').textContent='';$('#status').textContent='Đang đọc trang…';
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});const url=new URL(tab.url);
    if(url.protocol!=='https:'||!['www.facebook.com','facebook.com','m.facebook.com'].includes(url.hostname))throw Error('Mở một tab Facebook và bấm tiện ích tại tab đó.');
    scanConfig={kind:$('#kind').value,keywords:$('#keywords').value,sector:$('#sector').value};
    const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id},args:[scanConfig],func:cfg=>{
      const visible=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;};
      const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
      const words=cfg.keywords.split(/[,;\n]/).map(s=>normalize(s.trim())).filter(Boolean);
      const links=[...document.querySelectorAll('a[href]')];const items=[];const seen=new Set();
      if(cfg.kind==='groups'){
        for(const a of links){if(!visible(a))continue;let u;try{u=new URL(a.href);}catch{continue;}
          if(!['www.facebook.com','facebook.com','m.facebook.com'].includes(u.hostname))continue;
          const m=u.pathname.match(/^\/groups\/([^/]+)\/?$/);if(!m||['feed','discover','search','joins'].includes(m[1]))continue;
          const name=(a.innerText||a.getAttribute('aria-label')||'').trim();const url='https://www.facebook.com/groups/'+m[1];
          if(name.length<3||seen.has(url))continue;seen.add(url);items.push({name:name.slice(0,300),url});if(items.length>=40)break;
        }
      }else{
        for(const article of document.querySelectorAll('[role="article"]')){if(!visible(article))continue;const body=(article.innerText||'').trim().slice(0,10000);if(body.length<20||words.length&&!words.some(w=>normalize(body).includes(w)))continue;
          const anchors=[...article.querySelectorAll('a[href]')];const permalink=anchors.find(a=>/\/groups\/[^/]+\/(posts|permalink)\/|\/posts\/|permalink\.php|story\.php/.test(a.href));
          if(!permalink)continue;const u=new URL(permalink.href);if(!['www.facebook.com','facebook.com','m.facebook.com'].includes(u.hostname))continue;
          u.hostname='www.facebook.com';u.hash='';for(const key of [...u.searchParams.keys()])if(!['story_fbid','id','fbid','comment_id'].includes(key))u.searchParams.delete(key);
          if(seen.has(u.href))continue;seen.add(u.href);const heading=article.querySelector('h2,h3,h4');items.push({name:(heading?.innerText||'Nhu cầu từ trang đang mở').slice(0,200),url:u.href,body});if(items.length>=30)break;
        }
      }
      return items;
    }});
    found=result.result||[];
    $('#preview').innerHTML=found.map((x,i)=>`<div class="item"><label><input type="checkbox" data-index="${i}"><strong>${esc(x.name)}</strong></label>${x.body?`<p>${esc(x.body)}</p>`:''}<small>${esc(x.url)}</small></div>`).join('');
    $('#status').textContent=found.length?`Đọc được ${found.length} mục. Kiểm tra nội dung rồi chọn mục muốn lưu.`:'Chưa tìm thấy mục phù hợp trên màn hình. Mở nhóm/bài đầy đủ, cuộn tới phần cần đọc rồi thử lại. Giao diện Facebook có thể không cung cấp liên kết bài cho tiện ích.';
    $('#save').hidden=!found.length;
  }catch(e){$('#status').textContent=e.message;}finally{$('#scan').disabled=false;}
});
$('#save').addEventListener('click',async()=>{
  $('#save').disabled=true;
  try{
    const server=address(),token=$('#token').value.trim();if(!token)throw Error('Dán mã ghép nối từ Cài đặt trước.');
    const items=[...document.querySelectorAll('[data-index]:checked')].map(el=>found[Number(el.dataset.index)]);if(!items.length)throw Error('Chọn ít nhất một mục.');
    const r=await fetch(server+'/api/capture',{method:'POST',headers:{'Content-Type':'application/json','X-KH-Token':token},body:JSON.stringify({...scanConfig,items})});const data=await r.json();if(!r.ok)throw Error(data.error);
    await chrome.storage.session.set({server,token});$('#status').textContent=`Đã thêm ${data.added} mục, ${data.duplicates} mục trùng, ${data.errors.length} lỗi.${data.errors.length?'\n'+data.errors.map(x=>`Mục ${x.index}: ${x.error}`).join('\n'):''}`;
  }catch(e){$('#status').textContent=e.message==='Failed to fetch'?'Không kết nối được server. Mở công cụ local và kiểm tra địa chỉ.':e.message;}finally{$('#save').disabled=false;}
});
