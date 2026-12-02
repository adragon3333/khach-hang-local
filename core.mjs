export const sectors = ['rental','ai'];
export const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
export function text(value, max=10000) { return String(value ?? '').trim().slice(0,max); }
export function requireText(value, name, max=10000) { const v=text(value,max); if(!v) throw Error(`Thiếu ${name}.`); return v; }
export function sector(value) { if(!sectors.includes(value)) throw Error('Chọn dịch vụ cho thuê trọ hoặc dịch vụ AI.'); return value; }
export function fbUrl(value, groupOnly=false) {
  let u; try { u=new URL(value); } catch { throw Error('Liên kết Facebook không hợp lệ.'); }
  if(u.protocol!=='https:' || !['facebook.com','www.facebook.com','m.facebook.com'].includes(u.hostname) || u.username || u.password || u.port) throw Error('Chỉ nhận liên kết HTTPS facebook.com.');
  const parts=u.pathname.split('/').filter(Boolean);
  if(groupOnly && (parts[0]!=='groups' || !parts[1] || ['feed','discover','joins','search'].includes(parts[1]))) throw Error('Cần liên kết một nhóm: https://www.facebook.com/groups/ten-nhom');
  u.hostname='www.facebook.com'; u.hash='';
  if(groupOnly) u.pathname='/groups/'+parts[1];
  const keep=new URLSearchParams();
  if(!groupOnly) for(const key of ['story_fbid','id','fbid','comment_id']) if(u.searchParams.has(key)) keep.set(key,u.searchParams.get(key));
  u.search=keep.toString(); u.pathname=u.pathname.replace(/\/$/,'') || '/';
  if(!groupOnly && (u.pathname==='/' || /^\/groups\/[^/]+$/.test(u.pathname)) && !u.search) throw Error('Cần liên kết trực tiếp tới bài viết hoặc hồ sơ khách; không dùng trang chủ hay trang nhóm.');
  return u.href;
}
export function scoreLead(body, keywords='') {
  const n=normalize(body); const words=keywords.split(/[,;\n]/).map(x=>normalize(x.trim())).filter(Boolean);
  const matched=[...new Set(words.filter(w=>n.includes(w)))];
  const signals=['can tim','dang tim','tim phong','can thue','muon thue','ai co','can mua','tu van','ngan sach','can dung'].filter(w=>n.includes(w));
  return {score:Math.min(100,matched.length*15+signals.length*20),matched,signals,method:'Từ khóa và tín hiệu trong văn bản; không phải dự đoán AI hay xác minh khách hàng.'};
}
export function renderTemplate(body, variables={}) { return body.replace(/\{\{\s*([^{}]+?)\s*\}\}/g,(_,key)=>text(variables[key],2000)||`{{${key}}}`); }
export function queryFor(keywords,area='') { return `site:facebook.com/groups/ ${text(keywords,200)} ${text(area,100)}`.trim(); }
