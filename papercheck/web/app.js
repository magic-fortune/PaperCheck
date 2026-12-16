'use strict';
const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el};
const addOption=(el,value,label)=>el.add(new Option(label,value));

let zh=navigator.language.startsWith('zh'),sample=false,files=[],report,seq=0,busy=false;
let selected=null,level='error',current=null,pageNo=1,renderID=0,toastID;
const choose=(en,cn)=>zh?cn:en;
const levels={error:['Fix first','优先处理'],review:['Review','需核对'],info:['Notes','提示']};
const typeClass=k=>k==='review'?'reviewFlag':k;
const icon=name=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
  el.classList.add('ic');el.setAttribute('aria-hidden','true');
  const use=document.createElementNS(el.namespaceURI,'use');
  use.setAttribute('href','#ic-'+name);el.append(use);return el;
};
const message=s=>{
  clearTimeout(toastID);
  const output=$('status');output.textContent=s;output.hidden=!s;
  document.body.classList.toggle('busy',busy&&!!s);
  if(s)toastID=setTimeout(()=>{output.hidden=true;document.body.classList.remove('busy')},6500);
};
function venueName(v){
 if(!zh)return v.name;
 return v.name.replace(' · Long',' · 长文').replace(' · Full',' · 长文').replace(' · Short',' · 短文');
}
const stageValue=()=>$('stages').querySelector('input:checked').value;
const stageLabel=rule=>zh?rule.zhLabel:rule.label;
const draftRules=new Map();
const draftKey=()=>$('venue').value+'/'+stageValue();
function rememberRules(){
 draftRules.set(draftKey(),{policy:$('policy').value,limit:$('limit').value});
}
function switchRules(){
 const draft=draftRules.get(draftKey());
 $('policy').value=draft?.policy??'auto';
 $('limit').value=draft?.limit??'';
 profileInfo();
}
function stageOptions(selected){
 const v=VENUES[$('venue').value];
 const group=$('stages');
 group.replaceChildren();
 for(const [id,rule] of Object.entries(v.stages)){
   const label=node('label'),input=node('input');
   input.type='radio';input.name='stage';input.value=id;
   input.checked=id===selected;
   const name=zh?rule.zhLabel:id==='initial'?'Initial':id==='final'?'Camera-ready':rule.label;
   const caption=rule.limit?rule.limit+choose(' pages',' 页'):
     rule.total?choose(rule.total+' total','共 '+rule.total+' 页'):choose('Check guide','需核对');
   label.append(input,node('span',name),node('small',caption));
   group.append(label);
 }
}
$('stages').onchange=switchRules;
function pageText(limit,total){
 const parts=[];
 if(limit)parts.push(choose('Body limit '+limit+' pages','正文上限 '+limit+' 页'));
 if(total)parts.push(choose('Total limit '+total+' pages','总计最多 '+total+' 页'));
 if(limit===0)parts.push(choose('Page checks off','页数检查已关闭'));
 if(!parts.length)parts.push(choose('No page preset','未预设页数'));
 return parts.join(' · ');
}
function profileInfo(){
 const settings=options();
 const {venue:v,rule,blind,limit,total,stage}=PaperCheck.resolveProfile(settings);
 $('venueLabel').textContent=venueName(v);
 $('limit').placeholder=rule.limit?String(rule.limit):'—';
 const custom=settings.limit!=null||settings.blind!=null;
 $('manual').hidden=!custom;
 $('mode').textContent=blind?choose('Anonymity checks on','检查匿名性'):
    stage==='final'?choose('Check for anonymous placeholders','检查终稿匿名占位符'):choose('Anonymity checks off','允许作者署名');
 const caps=pageText(limit,total);
 $('pageRule').textContent=[caps,rule.paper].filter(Boolean).join(' · ');
 const extra=limit==null&&total==null?choose(' Check the page limit in your decision or instructions.',' 请按会议通知核对页数。'):'';
 $('reason').textContent=(zh?rule.zhNote:rule.note)+extra;
 $('guide').href=rule.url;
 $('guide').textContent=choose('Official guide ↗','官方指南 ↗');
 $('extraGuide').hidden=!rule.extra;
 if(rule.extra){$('extraGuide').href=rule.extra;$('extraGuide').textContent=choose('More guidance ↗','补充说明 ↗')}
 $('overrideHint').hidden=!custom;
 $('overrideHint').textContent=settings.blind===false&&rule.blind?
   choose('Anonymity is off for an anonymous submission.','当前稿件要求匿名，手动设置已关闭匿名检查。'):
   settings.limit!=null&&rule.total?choose('Manual page settings replace both page limits.','手动页数会覆盖正文和整份 PDF 的上限。'):
   choose('Manual settings apply to this stage only.','手动设置仅用于当前会议的这一阶段。');
}

let venueRows=[],activeRow=-1;
function moveVenue(next,show=true){
 const search=$('venueSearch');
 venueRows[activeRow]?.classList.remove('cursor');
 activeRow=next;
 const row=venueRows[next];
 if(!row){search.removeAttribute('aria-activedescendant');return}
 row.classList.add('cursor');
 search.setAttribute('aria-activedescendant',row.id);
 if(show)row.scrollIntoView({block:'nearest'});
}
function filterVenues(){
 const list=$('venueList'),query=$('venueSearch').value;
 const matches=PaperCheck.findVenues(query);
 const grouped=new Map();
 if(!query.trim())grouped.set(choose('Current selection','当前选择'),[VENUES[$('venue').value]]);
 for(const v of matches){
   if(!query.trim()&&v.id===$('venue').value)continue;
   const key=zh?v.categoryZh:v.category;
   if(!grouped.has(key))grouped.set(key,[]);
   grouped.get(key).push(v);
 }
 list.replaceChildren();venueRows=[];activeRow=-1;
 for(const [group,entries] of grouped){
   const section=node('div',null,'choices');
   section.setAttribute('role','group');section.setAttribute('aria-label',group);
   const title=node('div',group,'category');title.setAttribute('aria-hidden','true');section.append(title);
   for(const v of entries){
     const item=node('div',null,'choice');
     item.id='target-'+v.id;
     item.setAttribute('role','option');
     const current=$('venue').value===v.id;
     item.setAttribute('aria-selected',String(current));
     const label=node('span',venueName(v));
     const anon=v.blind?choose('Anonymous','匿名'):choose('Named','可署名');
     item.append(label,node('small',anon+(v.limit?' · '+v.limit+choose(' pp',' 页'):'')));
     if(current)item.append(icon('check'));
     item.onclick=()=>closePicker(v.id);
     venueRows.push(item);section.append(item);
   }
   list.append(section);
 }
 $('noVenues').hidden=!!venueRows.length;
 $('venueCount').textContent=String(venueRows.length);
 list.scrollTop=0;
 const selected=venueRows.findIndex(el=>el.getAttribute('aria-selected')==='true');
 moveVenue(!query.trim()&&selected>=0?selected:0,false);
}
function pickerView(open){
 $('preferences').hidden=open;$('venuePicker').hidden=!open;
 $('settingsTitle').hidden=open;$('venueTitle').hidden=!open;$('back').hidden=!open;
 $('settings').setAttribute('aria-labelledby',open?'venueTitle':'settingsTitle');
 $('settings').scrollTop=0;
}
function openPicker(){
 pickerView(true);
 $('venueSearch').value='';$('venueSearch').focus();filterVenues();
}
function closePicker(id){
 if(id&&id!==$('venue').value){
   $('venue').value=id;
   stageOptions('initial');
   switchRules();
 }
 pickerView(false);$('chooseVenue').focus();
}
$('chooseVenue').onclick=openPicker;
$('back').onclick=()=>closePicker();
$('venueSearch').oninput=filterVenues;
$('venueSearch').onkeydown=e=>{
 if(e.isComposing)return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   if(venueRows.length)moveVenue((activeRow+(e.key==='ArrowDown'?1:-1)+venueRows.length)%venueRows.length);
 }else if(e.key==='Enter'){
   e.preventDefault();venueRows[activeRow]?.click();
 }else if(e.key==='Escape'){
   e.preventDefault();closePicker();
 }
};
$('settings').addEventListener('cancel',e=>{
 if(!$('venuePicker').hidden){e.preventDefault();closePicker()}
});
const controls=['venue','policy','names','limit','column','minFont','dpi'];
function saveValues(){return {stage:stageValue(),...Object.fromEntries(controls.map(k=>[k,$(k).value]))}}
function setValues(obj){
 draftRules.clear();
 for(const k of controls)$(k).value=obj[k];
 stageOptions(obj.stage);
 rememberRules();
 profileInfo();
}
let saved;
function openSettings(){
  pickerView(false);setValues(saved);$('controls').open=false;$('settings').showModal();
}
function translate(){
 document.documentElement.lang=zh?'zh-CN':'en';
 for(const e of document.querySelectorAll('[data-zh]')){
   e.dataset.en??=e.textContent;e.textContent=zh?e.dataset.zh:e.dataset.en;
 }
 $('lang').querySelector('span').textContent=zh?'EN':'中文';
 for(const [key,pair] of Object.entries({prev:['Previous page','上一页'],next:['Next page','下一页'],fig:['Print preview','印刷预览'],export:['Export report','导出报告'],manage:['Manage files','文件管理']})){
   $(key).title=choose(...pair);$(key).setAttribute('aria-label',choose(...pair));
 }
 for(const [key,pair] of Object.entries({images:['Artwork','预览文件'],simulation:['Comparison','对比模式'],palette:['Palette','配色方案']}))$(key).setAttribute('aria-label',choose(...pair));
 for(const el of document.querySelectorAll('.x'))el.setAttribute('aria-label',choose('Close','关闭'));
 $('venueSearch').placeholder=choose('Search name, field or year','搜索会议、领域或年份');
 $('venueSearch').setAttribute('aria-label',choose('Search conferences','搜索会议'));
 $('back').setAttribute('aria-label',choose('Back to settings','返回检查设置'));
 for(const option of $('simulation').options)option.textContent=visionName(option.value);
 stageOptions(stageValue());profileInfo();layout();
 if(files.length)renderIssues();
}
function layout(){
 const active=!!files.length;
 document.body.classList.toggle('reading',active);
 $('start').hidden=active;$('demo').hidden=active;
 for(const k of ['workspace','nav','export'])$(k).hidden=!active;
 $('sample').hidden=!sample;
 const profile=venueName(VENUES[$('venue').value])+' · '+stageLabel(VENUES[$('venue').value].stages[stageValue()]);
 const manual=$('policy').value==='auto'&&$('limit').value===''?'':choose(' · Custom',' · 自定义');
 $('profileLabel').textContent=profile+manual;
 $('tune').querySelector('span').textContent=profile+manual;
 $('tune').title=profile+manual;
 if(!active)return;
 const {pages,checks,blind,warnings}=report;
 const count=zh?files.length+' 个文件':files.length+(files.length===1?' file':' files');
 const length=pages?' · '+pages+(zh?' 页':pages===1?' page':' pages'):'';
 $('scope').textContent=count+length+' · '+(blind?choose('Anonymous review','匿名审稿'):choose('Named authors','允许署名'));
 const list=[node('b',zh?'已执行 '+checks.length+' 组检查':checks.length+' check groups run')];
 for(const s of warnings)list.push(node('p',zh?localNote(s):s));
 list.push(node('p',pageText(report.limit,report.total)),node('p',zh?report.rule.zhNote:report.rule.note));
 for(const entry of report.pageCounts){
   const body=choose('Estimated body ','正文约 ')+entry.body+(report.limit?' / '+report.limit:'')+choose(' pages',' 页');
   const full=choose('PDF ','共 ')+entry.pages+(report.total?' / '+report.total:'')+choose(' pages',' 页');
   const boundary=entry.boundaryFound?'':choose(' · No end section detected',' · 未识别到正文结束位置');
   list.push(node('p',entry.file+' · '+body+' · '+full+boundary));
 }
 $('coverage').replaceChildren(...list);
 const severe=warnings.some(w=>!w.startsWith('Browser PDF'));
 $('limitations').classList.toggle('partial',severe);
 $('limitations').querySelector('span').textContent=severe?choose('Some checks need additional files','部分检查缺少文件，查看范围'):choose('Coverage and limitations','查看检查范围与限制');
}
function fileDialog(){
 $('files').replaceChildren();
 files.forEach((f,i)=>{
   const row=node('div',null,'row'),remove=node('button',null,'remove'),go=node('button');
   go.append(icon('file'),node('span',f.name));
   remove.append(icon('close'));remove.setAttribute('aria-label',choose('Remove ','移除 ')+f.name);
   go.onclick=()=>{$('fileDialog').close();selected=null;renderIssues();showFile(f)};
   remove.onclick=()=>{
     if(busy)return;
     files.splice(i,1);dispose([f]);$('fileDialog').close();update();
   };
   row.append(go,remove);$('files').append(row);
 });
 $('add').querySelector('span').textContent=sample?choose('Replace example with my files','改用自己的文件'):choose('Add files','添加文件');
 $('fileDialog').showModal();
}
function description(item){
 const file=files.find(f=>f.name===item.file);
 const id=item.id;
 const meta=id==='anon.metadata'||id==='anon.metadataHint';
 const where=meta?choose('Properties','文档属性'):item.page?choose('Page '+item.page,'第 '+item.page+' 页'):item.line?choose('Line '+item.line,'第 '+item.line+' 行'):'';
 let example='',title=zh?(PC_TITLES[id]||item.title):item.title;
 let advice=zh?(PC_ZH[id]||item.detail):item.detail;
 if(id==='anon.metadata'){
   const k=item.detail.match(/^Inspect (.+) and clear/)?.[1];
   if(k&&file.metadata?.[k])example=k+'  ·  '+String(file.metadata[k]).slice(0,120);
   advice=choose('Clear the author in the PDF export settings, then rebuild the review copy. The name is visible in document properties even when the page says “Anonymous”.','请在导出设置里清空作者，再生成匿名版 PDF。即使首页署名为 Anonymous，文档属性仍可能显示姓名。');
 }else if(id==='anon.email'&&item.page){
   example=file.pages[item.page-1].text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0]||'';
 }else if(id==='anon.link'&&item.page){
   example=file.pages[item.page-1].links.find(x=>/github|orcid|bitbucket|gitlab/i.test(x))||'';
 }else if(id==='data.conflict'){
   example=item.title.replace(' vs ','  ≠  ');
   title=choose('Reported values differ','同一指标的数值不一致');
   const first=item.detail.match(/^First seen in (.+?) (p\.|line) (\d+)\./);
   if(zh&&first)advice='另一个值在 '+first[1]+' 第 '+first[3]+(first[2]==='line'?' 行':' 页')+'。请确认两处的数据划分、单位和精度是否一致。';
 }else if(id==='ref.missing'){
   example=item.title.split(' · ').pop();
   advice=choose('No matching key in the supplied bibliography. Check the spelling or include the missing .bib file.','本次加入的文献库里找不到这个键。请核对拼写，或补充引用它的 .bib 文件。');
 }else if(zh&&item.title.includes(' · ')){
   example=item.title.split(' · ').slice(1).join(' · ');
 }else if(zh&&id==='ref.missingNumber')example=item.title.match(/\[\d+\]/)?.[0]||'';
 if(zh&&id==='layout.limit'){
   const pages=item.title.match(/(\d+) pages, limit (\d+)/);
   if(pages)example='正文约 '+pages[1]+' 页，当前上限 '+pages[2]+' 页';
 }
 if(id==='figure.contrast')example=item.detail.split(' · ')[0];
 return {title,advice,example,location:[file.name,where].filter(Boolean).join('  ·  ')};
}
function renderIssues(){
 const counts=$('counts'),results=$('items');
 counts.replaceChildren();results.replaceChildren();
 const all=report.issues;
 for(const [k,label] of Object.entries(levels)){
   const n=all.filter(x=>x.level===k).length;
   const b=node('button',null,typeClass(k));b.setAttribute('aria-pressed',String(level===k));
   b.append(node('span',choose(...label)),node('b',n));b.disabled=!n;
   b.onclick=()=>{if(k!==level){level=k;selected=all.find(i=>i.level===level);renderIssues();focusIssue(selected);results.scrollTop=0}};
   counts.append(b);
 }
 if(!all.length){
    const empty=node('div',null,'empty');
    empty.append(icon('check'),choose('No findings in the checks run. Verify the final copy before submission.','本次检查没有发现问题，投稿前仍请核对成稿。'));
    results.append(empty);return;
 }
 for(const item of all.filter(i=>i.level===level)){
   const row=node('article',null,'issue'),button=node('button'),text=node('span');
   const d=description(item);
   row.dataset.rule=item.id;
   text.append(node('strong',d.title),node('small',d.location));
   button.append(node('i',null,'dot '+typeClass(item.level)),text,icon('down'));
   const detail=node('div',null,'explanation');
   if(d.example)detail.append(node('code',d.example));
   if(d.advice)detail.append(node('p',d.advice));
   row.append(button,detail);
   expand(row,selected===item);
   button.onclick=()=>{
     const old=results.querySelector('.chosen');
     if(old)expand(old,false);
     selected=selected===item?null:item;
     if(selected){
       expand(row,true);focusIssue(item);
       const zone=results.getBoundingClientRect(),box=row.getBoundingClientRect();
       if(box.bottom>zone.bottom)results.scrollTop+=Math.min(box.top-zone.top,box.bottom-zone.bottom)+4;
       else if(box.top<zone.top)results.scrollTop+=box.top-zone.top-4;
     }else $('viewport').querySelectorAll('.highlight').forEach(n=>n.remove());
   };
   results.append(row);
 }
}
function expand(row,yes){
 row.classList.toggle('chosen',yes);
 row.querySelector('button').setAttribute('aria-expanded',String(yes));
 row.querySelector('.explanation').hidden=!yes;
}
function focusIssue(item){
 if(item)showFile(files.find(f=>f.name===item.file),item.page||1,item);
}
function update(){
 const first=files[0];
 if(!first)sample=false;
 report=PaperCheck.check(files,options());
 selected=report.issues[0]||null;level=selected?.level||'error';
 layout();
 $('images').replaceChildren();
 files.forEach((f,i)=>{if(f.bitmap||f.doc)addOption($('images'),i,f.name)});
 $('pageNumber').value=1;
 $('items').scrollTop=0;
 $('gallery').replaceChildren();seq++;
 $('files').replaceChildren();
 if(!first){
   renderID++;current=null;pageNo=1;
   for(const id of ['items','viewport','counts','coverage','currentFile','scope','position'])$(id).replaceChildren();
   return;
 }
 renderIssues();
 if(selected)focusIssue(selected);
 else showFile(files.find(f=>f.doc)||first);
}
// Locate only evidence actually present on the selected PDF page.
function matchesIssue(item,w){
 const s=w.str;
 if(!s.trim()||!item)return false;
 switch(item.id){
   case 'final.placeholder':return /anonymous|withheld|匿名作者/i.test(s);
   case 'anon.email':return /[\w.+-]+@[\w.-]+\./.test(s);
   case 'anon.name':return options().names.some(n=>n.length>1&&s.toLowerCase().includes(n.toLowerCase()));
   case 'anon.selfcite':return /our (previous|prior|earlier)|we previously|我们此前/i.test(s);
   case 'anon.link':return /github\.com|gitlab|orcid/i.test(s);
   case 'anon.institution':return /\buniversity\b|institute of technology|大学/i.test(s);
   case 'anon.funding':return /acknowledg|supported by|funded by|grant no|致谢|资助/i.test(s);
   case 'layout.font':return w.height>0&&w.height<(options().minFont??6);
   case 'layout.glyph':return /�|□|\(cid:/.test(s);
   case 'ref.unresolved':return /\?\?|\[\?\]/.test(s);
   case 'ref.missingNumber':return s.includes(item.title.match(/\[\d+\]/)?.[0]||'\u0000');
   case 'data.conflict':return item.title.split(' · ').pop().split(' vs ').some(v=>s.includes(v)&&v.length>=3);
   default:return false;
 }
}
function centerOn(container,target){
 const y=target.getBoundingClientRect().top-container.getBoundingClientRect().top;
 container.scrollTop+=y-container.clientHeight*.32;
}
async function showFile(f,page=1,item=null){
 if(!f)return;
 const id=++renderID;
 const viewport=$('viewport');
 current=f;pageNo=page;
 $('currentFile').textContent=f.name;
 $('pager').hidden=!f.doc;
 $('fig').hidden=!(f.doc||f.bitmap);
 $('position').textContent=page+' / '+(f.doc?.numPages||1);
 $('prev').disabled=page<=1;$('next').disabled=page>=(f.doc?.numPages||1);
 try{
   const sheet=node('div',null,'sheet');
   if(f.doc){
     const pg=await f.doc.getPage(page);
     if(id!==renderID)return;
     const size=pg.getViewport({scale:1});
     const v=pg.getViewport({scale:1840/Math.max(size.width,size.height)});
     const c=canvas(Math.ceil(v.width),Math.ceil(v.height));
     const paint=pg.render({canvasContext:c.getContext('2d'),viewport:v});
     await paint.promise;
     if(id!==renderID)return;
     sheet.append(c);
     if(item&&item.id!=='anon.metadata'&&size.rotation===0){
       const words=await pg.getTextContent();
       for(const w of words.items){
         if(!w.str||!matchesIssue(item,w))continue;
         const [x,y]=size.convertToViewportPoint(w.transform[4],w.transform[5]);
         const mark=node('div',null,'highlight');
         Object.assign(mark.style,{left:(x-1)/size.width*100+'%',top:(y-w.height*.92)/size.height*100+'%',
            width:(w.width+2)/size.width*100+'%',height:w.height*1.22/size.height*100+'%'});
         sheet.append(mark);
       }
     }
   }else if(f.bitmap){
     const b=f.bitmap,k=Math.min(1,1800/Math.max(b.width,b.height));
     const c=canvas(Math.max(1,Math.round(k*b.width)),Math.max(1,Math.round(k*b.height)));
     c.getContext('2d').drawImage(b,0,0,c.width,c.height);sheet.classList.add('image');sheet.append(c);
   }else{
     sheet.className='source';
     const lines=f.text.split(/\r?\n/),line=item?.line||1;
     const from=lines.length>3000?Math.max(0,line-200):0;
     const to=lines.length>3000?Math.min(lines.length,line+300):lines.length;
     if(from)sheet.append(node('small',choose('Excerpt','源码节选')));
     for(let i=from;i<to;i++){
       const row=node('div',null,i+1===item?.line?'hit':'');
       row.append(node('i',i+1),node('span',lines[i].slice(0,3000)));sheet.append(row);
     }
   }
   if(id!==renderID)return;
   viewport.replaceChildren(sheet);viewport.scrollTop=0;
   const mark=sheet.querySelector('.highlight,.hit');
   if(mark)centerOn(viewport,mark);
 }catch(e){
   if(id===renderID)viewport.replaceChildren(node('p',choose('Preview unavailable. Open the original file to review this location.','预览无法加载，请打开原文件核对。'),'empty'));
 }
}
const options=()=>{
  const o={venue:$('venue').value,stage:stageValue(),names:$('names').value.split(/\n|,|，/).map(s=>s.trim()).filter(Boolean)};
  if($('policy').value!=='auto')o.blind=$('policy').value==='blind';
  for(const k of ['limit','column','minFont','dpi'])if($(k).value!==''&&$(k).validity.valid)o[k]=Number($(k).value);
  return o;
};
function dispose(items){
 for(const f of items){
   f.bitmap?.close();
   // PDF.js releases the document via its loading task, including the worker.
   if(f.doc)void f.doc.loadingTask.destroy().catch(()=>{});
 }
}
function download(blob,name){
 const a=node('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
async function readPDF(file){
 const lib=await import('./vendor/pdf.mjs');
 const url=p=>new URL('./vendor/'+p,location.href).href;
 lib.GlobalWorkerOptions.workerSrc=url('pdf.worker.mjs');
 const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useWasm:false,
   cMapUrl:url('cmaps/'),cMapPacked:true,standardFontDataUrl:url('standard_fonts/'),stopAtErrors:false});
 try{
  const doc=await task.promise;
  if(doc.numPages>400)throw Error(choose('PDF exceeds 400 pages','PDF 超过 400 页'));
  const m=await doc.getMetadata(),metadata={...m.info,'dc:creator':m.metadata?.get('dc:creator')};
  const pages=[];
  for(let i=1;i<=doc.numPages;i++){
    message(file.name+'  ·  '+i+' / '+doc.numPages);
    const p=await doc.getPage(i),{items}=await p.getTextContent(),ann=await p.getAnnotations(),v=p.getViewport({scale:1});
    let text='',small=null,edge=null;
    const sizes=new Map();
    for(const w of items){
      if(w.str===undefined)continue;
      text+=w.str+(w.hasEOL?'\n':' ');
      if(!w.str.trim())continue;
      const sz=Math.round(w.height*10)/10;
      sizes.set(sz,(sizes.get(sz)||0)+w.str.length);
      const [x,y]=v.convertToViewportPoint(w.transform[4],w.transform[5]);
      edge=Math.min(edge??Infinity,x,v.width-x-w.width,y-sz,v.height-y);
    }
    for(const [size,n] of sizes)if(n>=5&&size>0)small=Math.min(small??Infinity,size);
    pages.push({text,links:ann.map(a=>a.url).filter(Boolean),notes:ann.map(a=>a.titleObj?.str).filter(Boolean),
       width:v.width,height:v.height,small,edge});p.cleanup();
  }
  return {name:file.name,kind:'pdf',pages,metadata,doc};
 }catch(e){await task.destroy().catch(()=>{});throw e}
}
const canvas=(w,h)=>{const c=node('canvas');c.width=w;c.height=h;return c};
function tones(img){
 const c=canvas(160,160),ctx=c.getContext('2d');ctx.drawImage(img,0,0,160,160);
 const d=ctx.getImageData(0,0,160,160).data,map=new Map();
 for(let i=0;i<d.length;i+=4){
   if(d[i+3]<200)continue;
   const rgb=[...d.slice(i,i+3)].map(x=>x&248);
   if(Math.max(...rgb)-Math.min(...rgb)<24)continue;
   const k=rgb.join(',');map.set(k,(map.get(k)||0)+1);
 }
 const fills=[...map].filter(([,n])=>n>300).map(([k])=>k.split(',').map(Number));
 const lum=([r,g,b])=>r*.2126+g*.7152+b*.0722;
 for(const a of fills)for(const b of fills)if(Math.abs(lum(a)-lum(b))<19&&Math.hypot(...a.map((v,i)=>v-b[i]))>55)return 'RGB '+a.join('/')+' and '+b.join('/');
}
async function read(file){
 const ext=file.name.split('.').pop().toLowerCase();
 if(file.size>64*1024*1024)throw Error(choose('File exceeds 64 MiB','单个文件超过 64 MiB'));
 if(ext==='pdf')return readPDF(file);
 if(['jpg','jpeg','webp','png'].includes(ext)){
    const bitmap=await createImageBitmap(file);
    if(bitmap.width*bitmap.height>40000000){bitmap.close();throw Error('Image exceeds 40 MP')}
    return {name:file.name,kind:'image',width:bitmap.width,height:bitmap.height,bitmap,pair:tones(bitmap)};
 }
 if(!['tex','sty','cls','log','bib','md','csv','txt'].includes(ext))throw Error(choose('Unsupported file type','暂不支持这个文件类型')+' · '+file.name);
 return {name:file.name,kind:['sty','cls'].includes(ext)?'tex':ext,text:await file.text()};
}
async function load(batch,demo=false){
 if(!batch.length||busy)return;
 busy=true;message(choose('Reading files…','读取中…'));const fresh=[];
 try{
   const base=sample||demo?[]:files;
   if(batch.length+base.length>100||batch.reduce((n,f)=>n+f.size,0)>150*1024**2)throw Error(choose('Use batches of up to 100 files and 150 MiB','一次检查最多 100 个文件，每批最多 150 MiB'));
   for(const file of batch){
     if(fresh.some(f=>f.name===file.name))throw Error(choose('Duplicate input name','文件同名')+' · '+file.name);
     fresh.push(await read(file));
   }
   const kept=base.filter(f=>!fresh.some(g=>g.name===f.name));
   const previous=files.filter(f=>!kept.includes(f));
   files=[...kept,...fresh];sample=demo;message('');update();
   dispose(previous);
 }catch(e){dispose(fresh.filter(f=>!files.includes(f)));message(e.message)}
 finally{busy=false;document.body.classList.remove('busy')}
}
const matrices={
 'Original':null,'Grayscale':[.213,.715,.072,.213,.715,.072,.213,.715,.072],
 'Protanopia':[.152,1.053,-.205,.115,.786,.099,-.004,-.048,1.052],
 'Deuteranopia':[.367,.861,-.228,.280,.673,.047,-.012,.043,.969],
 'Tritanopia':[1.256,-.077,-.179,-.078,.931,.147,.005,.691,.304],
 'Single column':null
};
function visionName(k){
 return zh?({'Original':'原图','Grayscale':'黑白打印','Protanopia':'红色盲模拟','Deuteranopia':'绿色盲模拟','Tritanopia':'蓝色盲模拟','Single column':'单栏缩放'})[k]:k;
}
async function gallery(){
 const n=++seq,g=$('gallery'),f=files[Number($('images').value)];
 g.replaceChildren();$('pdfcontrols').hidden=!f?.doc;
 if(!f?.bitmap&&!f?.doc){g.append(node('p',choose('Select an image or PDF to begin.','请选择图片或 PDF。')));return}
 try{
   let src=f.bitmap;
   if(f.doc){
     $('pageNumber').max=f.pages.length;
     $('pageNumber').value=Math.min(f.pages.length,Math.max(1,Math.floor(Number($('pageNumber').value)||1)));
     const p=await f.doc.getPage(Math.min(f.pages.length,Math.max(1,Math.floor(Number($('pageNumber').value)||1))));
     const size=p.getViewport({scale:1}),v=p.getViewport({scale:1200/Math.max(size.width,size.height)});
     src=canvas(v.width,v.height);
     await p.render({canvasContext:src.getContext('2d'),viewport:v}).promise;
   }
   if(n!==seq||!$('lab').open)return;
   const col=options().column||85;
   for(const [key,m] of Object.entries(matrices)){
     if(key!=='Original'&&key!==$('simulation').value)continue;
     const single=key==='Single column',scale=Math.min(single?col/25.4*96/src.width:1,1300/Math.max(src.width,src.height));
     const c=canvas(Math.max(1,Math.round(scale*src.width)),Math.max(1,Math.round(scale*src.height))),ctx=c.getContext('2d');
     ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(src,0,0,c.width,c.height);
     if(m){
       const d=ctx.getImageData(0,0,c.width,c.height),v=d.data;
       for(let i=0;i<v.length;i+=4){
         const r=v[i],a=v[i+1],b=v[i+2];
         for(let j=0;j<3;j++)v[i+j]=m[j*3]*r+m[j*3+1]*a+m[j*3+2]*b;
       }
       ctx.putImageData(d,0,0);
     }
     if(single)c.style.width=col+'mm';
     const box=node('figure'),caption=node('figcaption',visionName(key)+(single?' · '+col+' mm':'')),save=node('button','PNG ↓','link');
     save.onclick=()=>c.toBlob(b=>download(b,f.name+'-'+key+'.png'));
     caption.append(save);box.append(caption,c);g.append(box);
   }
  }catch(e){if(n===seq)g.replaceChildren(node('p',choose('Preview unavailable','预览暂不可用')))}
}
const palettes={ACM:['#213e75','#3578b6','#d47431','#8b98aa','#297a72','#965a84'],Nature:['#234b7a','#d97732','#388778','#965887','#8896a8','#d6aa3a'],Science:['#036c87','#d05245','#5c539b','#53a68b','#dba03b','#718192'],IEEE:['#15376b','#458fc3','#777777','#c17037','#289283','#9d4b6d']};
function snippet(){
 const colors=palettes[$('palette').value];$('swatches').replaceChildren();
 colors.forEach(x=>{const dot=node('i');dot.style.background=x;dot.title=x;$('swatches').append(dot)});
 $('snippet').textContent=['from matplotlib.container import BarContainer','colors = '+JSON.stringify(colors),
 'hatches = ["///", "\\\\\\\\", "..", "xx", "--", "++"]','for ax in fig.axes:',
 '    groups = [g for g in ax.containers if isinstance(g, BarContainer)]',
 '    for i, group in enumerate(groups):','        for bar in group:',
 '            bar.set(facecolor=colors[i % len(colors)],',
 '                    hatch=hatches[i % len(hatches)],',
 '                    linewidth=0.6, edgecolor="white" if i == 0 else "#17263b")',
 '    if groups and ax.get_legend():','        ax.legend()','# Save the styled figure to a separate file.'].join('\n');
}
for(const k of Object.keys(matrices).slice(1))addOption($('simulation'),k,visionName(k));
$('venue').value=PaperCheck.DEFAULT_VENUE;stageOptions('initial');saved=saveValues();
const defaults={...saved};
$('lang').onclick=()=>{zh=!zh;translate()};
$('profile').onclick=$('tune').onclick=openSettings;
$('preferences').onsubmit=e=>{
 e.preventDefault();
 saved=saveValues();
 $('settings').close();update();
};
$('settings').onclose=()=>setValues(saved);
$('reset').onclick=()=>setValues(defaults);
for(const k of ['policy','limit'])$(k).oninput=()=>{rememberRules();profileInfo()};
$('limit').oninvalid=()=>{$('controls').open=true};
$('limitations').onclick=()=>$('info').showModal();
for(const dialog of document.querySelectorAll('dialog')){
 dialog.querySelector('.x').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const b=dialog.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
 });
}
$('manage').onclick=fileDialog;
$('prev').onclick=()=>showFile(current,pageNo-1);
$('next').onclick=()=>showFile(current,pageNo+1);
$('fig').onclick=()=>{
 $('images').value=String(files.indexOf(current));
 $('pageNumber').value=pageNo;
 $('simulation').value='Grayscale';
 $('lab').querySelector('details').open=false;
 $('lab').showModal();gallery();
};
$('lab').onclose=()=>{seq++;$('gallery').replaceChildren()};
$('picker').onchange=e=>{load([...e.target.files]);e.target.value=''};
$('drop').onclick=()=>{if(!busy)$('picker').click()};
$('add').onclick=()=>{$('fileDialog').close();$('picker').click()};
document.ondragover=e=>{
 if(!e.dataTransfer.types.includes('Files'))return;
 e.preventDefault();if(!document.querySelector('dialog[open]'))document.body.classList.add('drag');
};
document.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('drag')};
document.ondrop=e=>{
 e.preventDefault();document.body.classList.remove('drag');
 if(!document.querySelector('dialog[open]'))load([...e.dataTransfer.files]);
};
$('clear').onclick=()=>{
 if(busy)return;
 const previous=files;files=[];message('');update();$('open').focus();
 dispose(previous);
};
$('demo').onclick=async()=>{
 try{
  const batch=await Promise.all(['review.pdf','bars.png','main.tex','references.bib','results.csv'].map(async name=>{
    const r=await fetch('./sample/'+name);if(!r.ok)throw Error('Sample unavailable');
    return new File([await r.blob()],name);
  }));
  await load(batch,true);
 }catch(e){message(e.message)}
};
$('export').onclick=()=>download(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),'papercheck-report.json');
$('pageNumber').onchange=$('simulation').onchange=gallery;
$('images').onchange=()=>{$('pageNumber').value=1;gallery()};
$('palette').onchange=snippet;
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('snippet').textContent);$('copy').textContent=choose('Copied','已复制');setTimeout(()=>{$('copy').textContent=choose('Copy code','复制代码')},1500)}
 catch{$('copy').textContent=choose('Select code to copy','请手动复制')}
};
snippet();translate();

