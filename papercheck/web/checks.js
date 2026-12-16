/* Shared offline engine. Files are data, never executed. */
(function(root) {
'use strict';
const venues = typeof module==='undefined' ? root.VENUES : require('./venues.js');
const DEFAULT_VENUE='isca26';
const sev = {error:0,review:1,info:2};
const number = /^[-+]?(?:\d+(?:\.\d+)?|\.\d+)%?$/;
const masked = s => !s || /^(?:anonymous(?: authors?)?|anonymi[sz]ed|redacted|withheld|blind review|n\/a|none|匿名(?:作者)?)[\s\d.*,-]*$/i.test(s.trim());
const removeComments = s=>s.replace(/(?<!\\)%.*$/gm,'');
const norm=s=>s.replace(/\s+/g,' ').trim().toLowerCase();
const lines=s=>String(s||'').split(/\r?\n/);
const where=(f,n)=>({file:f.name,...(f.kind==='pdf'?{page:n}:{line:n})});
function parseCsv(text) {
  const out=[]; let row=[], val='', quoted=false;
  for(let i=0;i<text.length;i++) {
    const c=text[i];
    if(c==='"'&&quoted&&text[i+1]==='"'){val+='"';i++}
    else if(c==='"') quoted=!quoted;
    else if(!quoted && (c===','||c==='\n')) {row.push(val.trim());val='';if(c==='\n'){out.push(row);row=[]}}
    else val+=c;
  }
  if(val||row.length)out.push([...row,val.trim()]);
  return out;
}
function resolveProfile(opts={}) {
 const venue=venues[opts.venue??DEFAULT_VENUE];
 if(!venue||typeof venue.blind!=='boolean') throw Error('Unknown conference profile. Choose an ID from "papercheck venues" and pass it with --venue.');
 const stage=opts.stage??'initial';
 if(typeof stage!=='string'||!Object.hasOwn(venue.stages,stage))
   throw Error(venue.name+' does not support this manuscript stage. Choose --stage '+Object.keys(venue.stages).join(' or ')+'.');
 const rule=venue.stages[stage];
 const blind=opts.blind??rule.blind;
 const limit=opts.limit??rule.limit;
 const total=opts.limit==null?rule.total:null;
 return {venue,stage,rule,blind,limit,total};
}
function check(files,opts={}) {
 const {venue,stage,rule,blind,limit,total}=resolveProfile(opts);
 const cameraReady=stage==='final'&&!blind;
 const pageCounts=[];
 const names=(opts.names||[]).filter(s=>s.trim().length>=2).map(norm);
 const margin=opts.margin??12, font=opts.minFont??6, dpi=opts.dpi??300;
 const issues=[],seen=new Set(), checks=new Set(), metrics=new Map(), warnings=[];
 const terms=new Map(), explained=new Set();
 const refs=new Map(), labels=new Map(), cites=[], used=[], bib=[], scoped=new Map();
 let hasTex=false, hasDatabase=false, nociteAll=false, pages=0, truncated=false;
 function add(level,id,pos,title,detail='') {
   const key=[id,pos.file,pos.page,pos.line,title].join('|');
   if(seen.has(key)) return;
   if(issues.length>=1200){truncated=true;return}
   seen.add(key); issues.push({...pos,level,id,title,detail:String(detail).slice(0,360)});
 }
 function mark(...ids){ids.forEach(id=>checks.add(id))}
 function metric(label,value,pos) {
   label=norm(label.replace(/[{}$]/g,''));
   value=value.trim().replace(/\\%/g,'%');
   if(!number.test(value)||!label)return;
   const unit=value.endsWith('%')?'%':'';
   const key=label+unit, prev=metrics.get(key), v=parseFloat(value);
   if(prev&&Math.abs(prev.v-v)>Number(opts.tolerance??0.00001)+1e-10)
     add('review','data.conflict',pos,label+' · '+prev.value+' vs '+value,
       'First seen in '+prev.pos.file+' '+(prev.pos.page?'p. '+prev.pos.page:'line '+prev.pos.line)+'. Verify split, units and rounding.');
   else if(!prev)metrics.set(key,{v,value,pos});
 }
 function identity(s,pos,src) {
   if(!blind)return;
   mark('identity.contact','identity.context','identity.institutions','identity.repository');
   const lowered=norm(s);
   if(names.some(name=>lowered.includes(name)))
     add(src?'review':'error','anon.name',pos,'Configured identity found','Review the matched name or affiliation. Check the visible PDF separately.');
   if(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(s)&&!/anonymous@|@anonymous\./i.test(s))
     add(src?'review':'error','anon.email',pos,'Email address exposed','Remove identifying addresses from the review copy.');
   if(/(?:github\.com|gitlab\.com|bitbucket\.org)\/(?!anonym(?:ous|ized)[\/_-])[\w.-]+\/|orcid\.org\/\d|github\.io\b/i.test(s))
     add('review','anon.link',pos,'Potential identity link','Inspect repository owners, redirects and account profiles.');
   if(/acknowledg(?:e)?ments?|\\begin\{acks\}|funded by|supported (?:in part )?by|grant (?:no\.?|number|#)|致谢|基金项目/i.test(s))
     add('review','anon.funding',pos,'Acknowledgement or funding disclosure','Check names, grant numbers and venue-specific instructions.');
   if(/(?:our|my) (?:own |previous |prior |earlier )+(?:research|study|work|paper)|we (?:previously|first) (?:showed|proposed)|我们此前/i.test(s))
     add('review','anon.selfcite',pos,'First-person attribution to earlier work','Read the nearby citation in context. Check the venue’s self-citation rules.');
   if(/\b(?:university|university of|institute of technology|department of|our lab(?:oratory)?)\b|大学|研究所/i.test(s))
     add('review','anon.institution',pos,'Possible affiliation in the text','A cited institution may be legitimate. Verify the context.');
 }
 function inspect(s,pos,src) {
   mark('text.glyphs','data.claims','text.abbreviations');
   for(const match of s.matchAll(/\b[A-Z]{3,8}\b/g)) {
     const token=match[0];
     if(/^(?:DOI|URL|PDF|ISBN|IEEE|ACM|USA|UTF|PNG|JPEG|CSV|RGB|FAQ|FIG|III|VII|VIII|TABLE|APPENDIX|ABSTRACT|INTRODUCTION|METHODS|RESULTS|SUMMARY|ORCID)$/.test(token))continue;
     if(s[match.index-1]==='('&&s[match.index+token.length]===')')explained.add(token);
     if(!terms.has(token))terms.set(token,{pos,count:0});
     terms.get(token).count++;
   }
   if(/�|□|\(cid:\d+\)/.test(s))add('review','layout.glyph',pos,'Unmapped glyph or square','Check the rendering. This can also be intentional notation.');
   if(/\?\?|\[\s*\?\s*\]/.test(s))add('review','ref.unresolved',pos,'Unresolved reference marker','Rebuild the bibliography and check the target.');
   // Repeated, scoped labels such as "D2 AP = 0.412" are much safer than bare numbers.
   for(const m of s.matchAll(/\b((?:[\w.-]+[/:])?D\d+\s+(?:AP|F1|AUC|accuracy|latency)|[\w.-]+\/[\w.-]+\/[\w.-]+)\s*(?:=|:|is)\s*([+-]?(?:\d+\.\d+|\.\d+|\d+)\\?%?)/gi))
     metric(m[1],m[2],pos);
   for(const m of s.matchAll(/\\(?:pcmetric|result)\{([^{}]+)\}\{([^{}]+)\}/gi))metric(m[1],m[2],pos);
   const cells=s.replace(/\\\\.*$/,'').split('&').map(x=>x.replace(/\\(?:textbf|emph|mathrm)\{([^{}]+)\}/g,'$1').trim());
   if(cells.length===2&&(/D\d+\s+(?:AP|F1|AUC|accuracy)/i.test(cells[0])||cells[0].includes('/'))) metric(cells[0],cells[1],pos);
 }
 function define(map,key,pos,tag){
   if(map.has(key)) add('error','ref.duplicate',pos,'Duplicate '+tag+' · '+key,'First declared in '+map.get(key).file);
   else map.set(key,pos);
 }
 function metadata(f) {
   const pos={file:f.name,page:1};mark('pdf.metadata');
   if(!blind)return;
   for(const [k,v] of Object.entries(f.metadata||{})) {
     if(!v||masked(String(v)))continue;
     if(/^(?:\/?author|dc:creator|creator_name|annotation author)$/i.test(k))
       add('error','anon.metadata',pos,'Author in PDF metadata','Inspect '+k+' and clear identifying metadata in the review build.');
     else if(names.some(n=>norm(String(v)).includes(n))||/[\w.-]+@[\w.-]+\.\w+/.test(v))
       add('review','anon.metadataHint',pos,'Possible identity in '+k,'Inspect document properties and XMP.');
   }
 }
 function pdf(f) {
   metadata(f); pages+=f.pages.length;
   mark('pdf.text','pdf.margins','pdf.size','pdf.pageCount','pdf.links');
   let ends=false, main=f.pages.length, justified=false;
   const front=rule.frontPages||0;
   if(front){
     mark('pdf.changeSummary');
     if(!/summary of (?:the )?(?:changes|revisions)|change summary|revision summary|changes (?:since|from|made)|修改说明/i.test(f.pages[0]?.text||''))
       add('review','layout.summary',where(f,1),'Verify the first-page change summary','The body count excludes page 1. Confirm that this page is the required change summary.');
   }
   if(cameraReady){
     mark('final.authors');
     const head=(f.pages[0]?.text||'').slice(0,1200).split(/\babstract\b|摘要/i)[0];
     if(/^\s*(?:anonymous(?: (?:authors?|submission|paper|submission to .+))?|authors? (?:withheld|removed|omitted) for (?:blind )?review|匿名作者)\s*$/im.test(head))
       add('review','final.placeholder',where(f,1),'Anonymous byline in final PDF','Confirm that the camera-ready PDF lists the authors and affiliations.');
   }
   if(limit==null&&total==null)warnings.push('No page cap set for this stage. Check the conference instructions or set a manual body limit.');
   if(total){
     mark('pdf.totalPages');
     if(f.pages.length>total)add('review','layout.total',where(f,total+1),
       'Total pages · '+f.pages.length+' > '+total, 'Check the overall limit including references. '+rule.note);
   }
   const cited=new Map(), numbered=new Set(), figures=new Map(), mentions=new Set();
   for(const [i,p] of f.pages.entries()){
     const pos=where(f,i+1), text=p.text||'';
     if(!text.trim())add('review','pdf.noText',pos,'No extractable text','A scan or outlined letters need visual review. OCR is not assumed.');
     if(i&&f.pages[0].width&&Math.abs(p.width-f.pages[0].width)>2)
       add('review','layout.page',pos,'Page width changes','Check the paper size or rotation.');
     if(rule.paper==='US Letter' && (Math.abs(p.width-612)>2||Math.abs(p.height-792)>2))
       add('review','layout.letter',pos,'US Letter expected','Verify the PDF dimensions against the '+venue.name+' guidelines.');
     if(p.edge!=null && p.edge<margin)add('review','layout.margin',pos,'Text within '+Math.max(0,Math.round(p.edge))+' pt of an edge','Check for overflow, headers or crop marks. Screening threshold '+margin+' pt.');
     if(p.small && p.small<font)add('review','layout.font',pos,'Small type · '+p.small.toFixed(1)+' pt','Inspect axis labels and footnotes. Superscripts may also trigger this warning.');
     if(p.overlap)add('review','layout.overlap',pos,'Possible text collision','Compare overlapping text boxes with the rendered page.');
     if(p.fonts){mark('pdf.embedding'); for(const name of p.fonts) add('review','layout.embedding',pos,'Font not embedded · '+name,'Embed fonts in the PDF export.');}
     if(p.dpi){mark('pdf.images');if(p.dpi<dpi)add('review','figure.dpi',pos,'Image at '+Math.round(p.dpi)+' dpi','Check intended size and export resolution.');}
     for(const link of p.links||[])identity(link,pos,false);
     for(const note of p.notes||[]) if(blind&&!masked(note))add('review','anon.annotation',pos,'Named PDF annotation','Inspect annotation authors before sharing the review copy.');
     let prior=0;
     for(const raw of lines(text)) {
       const s=raw.trim();
       // An exempt end section can end the body without starting the bibliography.
       if(i>=front && !justified && venue.bodyEnd?.includes(norm(s).replace(/^(?:\d+\.?\s+)/,''))){
         main=i+(prior>70?1:0);justified=true;
       }
       if(i>=front && !ends && /^(?:\d+\.?\s+)?(?:references|bibliography|参考文献)\s*$/i.test(s)){
         ends=true; if(!justified)main=i+(prior>70?1:0);justified=true;
       }
       if(ends){
         const row=s.match(/^\[(\d+)\]\s*/);
         if(row){if(numbered.has(row[1]))add('review','ref.numberDuplicate',pos,'Repeated reference ['+row[1]+']');numbered.add(row[1]);}
         if(rule.fullAuthors&&/\bet al\./i.test(s))add('review','ref.style',pos,'Shortened author list in references','Check whether all authors are listed.');
         continue;
       }
       if(!s)continue;
       prior+=s.length; identity(s,pos,false); inspect(s,pos,false);
       for(const m of s.matchAll(/\[(\d+(?:\s*[,–-]\s*\d+)*)\]/g)){
         for(const part of m[1].split(',')){
           const [a,b]=part.split(/[-–]/).map(Number);
           if(a<10000)cited.set(String(a),pos);
           if(b&&b-a<1000)for(let k=a+1;k<=b;k++)cited.set(String(k),pos);
         }
       }
       const cap=s.match(/^(?:Figure|Fig\.?|Table)\s+(\d+)[.:]/i);
       if(cap)figures.set((/^T/i.test(s)?'Table ':'Figure ')+cap[1],pos);
       else for(const m of s.matchAll(/\b(Fig(?:ure)?\.?|Table)\s+(\d+)\b/gi))mentions.add((/^T/i.test(m[1])?'Table ':'Figure ')+m[2]);
     }
   }
   main=Math.max(0,main-front);
   pageCounts.push({file:f.name,body:main,pages:f.pages.length,boundaryFound:justified});
   if(limit>0&&main>limit)add('review','layout.limit',{file:f.name,page:front+limit+1},'Estimated body · '+main+' pages, limit '+limit, (justified?'Estimated from an end section heading. ':'No references boundary found. ')+rule.note);
   if(numbered.size){mark('pdf.references');for(const [n,pos] of cited)if(!numbered.has(n))add('review','ref.missingNumber',pos,'No extracted entry for ['+n+']','Check bibliography extraction and numbering.');}
   for(const [name,pos] of figures)if(!mentions.has(name))add('review','ref.unmentioned',pos,name+' may be uncited','Caption detected without a matching mention.');
   if(!f.native)warnings.push('Browser PDF checks omit embedded font and raster-DPI inspection. Use the CLI for those.');
 }
 for(const f of files){
   if(f.kind==='pdf'){pdf(f);continue}
   if(f.kind==='image'){
     mark('figure.print');const pos={file:f.name};
     const actual=f.width*25.4/(opts.column||85);
     if(actual<dpi)add('review','figure.dpi',pos,'Single-column resolution · '+Math.round(actual)+' dpi','At '+(opts.column||85)+' mm. Aim for '+dpi+' dpi or use vector artwork.');
     if(f.pair)add('review','figure.contrast',pos,'Similar tones in grayscale',f.pair+' · add markers or hatches. Dominant fills may include non-data elements.');
     continue;
   }
   if(f.kind==='csv'){
     mark('data.csv');
     const [header,...rows]=parseCsv(f.text.replace(/^\uFEFF/,''));
     if(!header||header[0].toLowerCase()!=='metric'||header[1]?.toLowerCase()!=='value')add('review','data.schema',{file:f.name},'Expected CSV headers metric,value');
     else rows.forEach((row,i)=>{if(!number.test(row[1]||''))add('review','data.number',where(f,i+2),'Invalid metric value');else metric(row[0],row[1],where(f,i+2))});
     continue;
   }
   const isTex=f.kind==='tex',isBib=f.kind==='bib';
   if(isTex)hasTex=true;
   if(isBib)hasDatabase=true;
   const txt=isTex||isBib?removeComments(f.text):f.text;
   if(isBib){
     mark('bib.keys','bib.duplicates');
     const entries=[...txt.matchAll(/^[ \t]*@(\w+)\s*[{(]\s*([^,}\s]+)\s*,/gm)];
     for(const [i,m] of entries.entries()){
       if(/comment|preamble|string/i.test(m[1]))continue;
       const pos=where(f,lines(txt.slice(0,m.index)).length);
       define(refs,m[2],pos,'citation key');bib.push([m[2],pos]);
       const body=txt.slice(m.index,entries[i+1]?.index);
       const title=body.match(/\btitle\s*=\s*[{"]([^\n"]+)/i)?.[1];
       const doi=body.match(/\bdoi\s*=\s*[{"]([^}"]+)/i)?.[1];
       if(!title)add('review','ref.format',pos,'No recognizable title · '+m[2]);
       for(const id of [title?.replace(/}[,]?\s*$/,''),doi].filter(Boolean)){
         const sig=norm(id).replace(/[{}]/g,'');
         if(scoped.has(sig))add('review','ref.sameWork',pos,'Possible duplicate work · '+m[2],scoped.get(sig));
         scoped.set(sig,m[2]);
       }
     }
     continue;
   }
   if(f.kind==='log')mark('latex.build');
   if(isTex)mark('tex.labels','tex.citations','tex.structure');
   let inRefs=false,stack=[];
   for(const [i,s] of lines(txt).entries()){
     const pos=where(f,i+1);
     if(f.kind==='log'){
       if(/Overfull \\[hv]box|Missing character|undefined (?:references|citations)|(?:Citation|Reference).*undefined|^! /i.test(s))
         add(s.startsWith('!')?'error':'review','latex.build',pos,'TeX build diagnostic',s);
       continue;
     }
     if(/\\begin\{thebibliography\}|^#{0,4}\s*(References|Bibliography)\s*$/i.test(s))inRefs=true;
     if(!inRefs){inspect(s,pos,isTex);identity(s,pos,isTex)}
     if(!isTex)continue;
     if(cameraReady){
       mark('final.authors');
       if(/\\author\*?(?:\[[^\]]*\])?\s*\{\s*(?:anonymous(?: authors?)?|匿名作者|withheld)\s*\}/i.test(s))
         add('review','final.placeholder',pos,'Anonymous author field in final source','Restore the author list and inspect the rendered title block.');
       if(/\\documentclass\s*\[[^\]]*\banonymous(?:\s*=\s*true)?\s*(?:,|\])|\\usepackage\s*\[[^\]]*\breview\s*(?:,[^\]]*)?\]\s*\{(?:cvpr|iccv|acl)\}/i.test(s))
         add('review','final.template',pos,'Review option in final source','Check the template options and rebuild in publication mode.');
     }
     if(blind){
       for(const m of s.matchAll(/\\(author|affiliation|institution|address|email|thanks|orcid|institute|authornote)\*?(?:\[[^\]]*\])?\s*\{([^}]*)/gi)){
         if(!masked(m[2])||(!m[2]&&!s.includes(m[0]+'}')))add('review','anon.tex',pos,'Identity field in source · '+m[1],'Anonymous document classes may hide this field. Inspect the compiled PDF and source distribution separately.');
       }
       if(/pdfauthor\s*=\s*\{(?!anonymous|})/i.test(s))add('review','anon.pdfauthor',pos,'Explicit PDF author in source');
     }
     for(const m of s.matchAll(/\\(begin|end)\{([^}]+)\}/g)){
       if(m[1]==='begin')stack.push([m[2],pos]);
       else if(stack.pop()?.[0]!==m[2])add('review','latex.environment',pos,'Check environment · '+m[2]);
     }
     for(const m of s.matchAll(/\\(label|bibitem|(?:auto|page|name|[cC]|eq)?ref|[a-zA-Z]*cite[a-zA-Z]*)\*?\s*(?:\[[^\]]*\]\s*){0,2}\{([^}]+)\}/g)){
       for(const k of m[2].split(',').map(x=>x.trim())){
         if(m[1]==='label')define(labels,k,pos,'label');
         else if(m[1]==='bibitem'){hasDatabase=true;define(refs,k,pos,'key')}
         else if(m[1].includes('cite')){if(k==='*')nociteAll=true;else cites.push([k,pos])}
         else used.push([k,pos]);
       }
     }
   }
   for(const [env,pos] of stack)add('review','latex.environment',pos,'Unclosed environment · '+env,'May close in another input file.');
 }
 if(hasTex){
   const keys=new Set(cites.map(c=>c[0])), pointers=new Set(used.map(u=>u[0]));
   if(hasDatabase) {
     for(const [key,pos] of cites)if(!refs.has(key))add('error','ref.missing',pos,'Missing citation · '+key,'Check all supplied bibliography files.');
     if(!nociteAll)for(const [key,pos] of bib)if(!keys.has(key))add('info','ref.unused',pos,'Unused bibliography entry · '+key);
   }else if(cites.length)warnings.push('Include the .bib file to resolve citation keys.');
   for(const [key,pos] of used)if(!labels.has(key))add('review','ref.target',pos,'Label not found · '+key,'Include all TeX inputs in this scan.');
   for(const [key,pos] of labels)if(!pointers.has(key)&&/^(fig|tab|eq)/i.test(key))add('info','ref.uncited',pos,'Unreferenced label · '+key);
 }
 for(const [term,entry] of terms)if(entry.count>=2&&!explained.has(term))
   add('info','text.acronym',entry.pos,'Check first use · '+term,'Repeated acronym without an expansion followed by the acronym in parentheses.');
 if(truncated)warnings.push('Findings capped at 1200. Review smaller batches.');
 if(!pages&&hasTex)warnings.push('Source-only scan. Include the built PDF for layout and visible identity checks.');
 issues.sort((a,b)=>sev[a.level]-sev[b.level]);
 return {version:'1.4.0',venue,stage,rule,blind,limit,total,pageCounts,files:files.map(f=>f.name),pages,checks:[...checks],metrics:metrics.size,issues,warnings:[...new Set(warnings)]};
}
// Search both languages irrespective of the active interface language.
function findVenues(query=''){
 const simplify=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const tokens=query.split(/\s+/).map(simplify).filter(Boolean);
 const compact=tokens.join('');
 const hits=[];
 for(const v of Object.values(venues)){
   const id=simplify(v.id),label=simplify(v.name);
   const title=label+id;
   const terms=title+simplify([v.category,v.categoryZh,v.aliases,'conference 会议'].join(' '));
   if(!tokens.every(t=>terms.includes(t)))continue;
   // Edition-specific shortcuts (ICML26) and exact titles take precedence.
   const score=!compact?0:label===compact?4:label.startsWith(compact)?3:id===compact?2:tokens.every(t=>title.includes(t))?1:0;
   hits.push({v,score});
 }
 return hits.sort((a,b)=>b.score-a.score).map(x=>x.v);
}
if(typeof module!=='undefined') module.exports={check,venues,findVenues,resolveProfile,DEFAULT_VENUE};
else root.PaperCheck={check,venues,findVenues,resolveProfile,DEFAULT_VENUE};
})(globalThis);
