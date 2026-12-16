const {test}=require('node:test');
const assert=require('node:assert/strict');
const {check,venues,findVenues}=require('../papercheck/web/checks.js');
const pdf=(n,text='Body text',size=[612,792])=>({kind:'pdf',name:'main.pdf',
  metadata:{Author:'Reviewer Example'},
  pages:Array.from({length:n},()=>({text,width:size[0],height:size[1]}))});
const checkFor=(v,f,overrides={})=>check([f],{venue:v,...overrides}).issues.map(i=>i.id);

test('all profiles have localized notes, valid IDs, source links and explicit review settings',()=>{
 const all=Object.values(venues);
 assert.equal(all.length,45);
 assert.equal(new Set(all.map(v=>v.name.split(' 20')[0])).size,33);
 assert.equal(new Set(all.map(v=>v.name)).size,all.length);
 for(const v of all){
   assert.match(v.id,/^[a-z0-9-]+$/);
   assert.ok(v.categoryZh&&v.zhNote&&v.category&&v.note);
   assert.equal(new URL(v.url).protocol,'https:');
   assert.match(v.checked,/^\d{4}-\d{2}-\d{2}$/);
   assert.match(v.name,/ 20\d\d\b/);
   assert.equal(v.journal,undefined);
   if(v.extra)assert.equal(new URL(v.extra).protocol,'https:');
   assert.equal(typeof v.blind,'boolean');
   assert.equal(checkFor(v.id,pdf(1)).includes('anon.metadata'),v.blind,v.name);
   assert.equal(checkFor(v.id,pdf(1),{stage:'final'}).includes('anon.metadata'),false);
   if(v.limit){
     assert.ok(Number.isInteger(v.limit)&&v.limit>0);
     assert.ok(!checkFor(v.id,pdf(v.limit)).includes('layout.limit'));
     assert.ok(checkFor(v.id,pdf(v.limit+1)).includes('layout.limit'));

   }
 }
});
test('venue lookups accept initials, fields, track, dates and Chinese queries',()=>{
 const ids=q=>findVenues(q).map(v=>v.id);
 assert.deepEqual(ids('ＱＣＥ'),['qce','qce-short']);
 assert.deepEqual(ids('ACL 短文'),['acl-short']);
 assert.equal(ids('EuroSys 2027')[0],'eurosys27');
 assert.equal(ids('ICML')[0],'icml26');
 for(const query of ['npj QI','TACO','PRL','期刊','journal','通用'])assert.deepEqual(ids(query),[]);
 assert.deepEqual(ids('量子'),['qce','qce-short']);
 assert.ok(ids('体系结构').includes('hpca'));
 assert.deepEqual(ids('no such venue 9999'),[]);
 assert.equal(ids('').length,Object.keys(venues).length);
});
test('defaults to ISCA 2026 and rejects removed profiles without switching policies',()=>{
 assert.equal(check([]).venue.id,'isca26');
 for(const venue of ['blind','open','nature','taco','npjqi','tmlr'])assert.throws(()=>check([],{venue}),/conference profile/);
});
test('old editions remain pinned, long and short limits are separate',()=>{
 assert.equal(venues.iclr.limit,10);
 assert.equal(venues.iclr26.limit,9);
 assert.equal(venues.eurosys.name,'EuroSys 2025');
 for(const [track,n,m] of [['acl',8,4],['emnlp',8,4],['fast',12,6],['qce',10,6]]){
   assert.equal(venues[track].limit,n);
   assert.equal(venues[track+'-short'].limit,m);
 }
 assert.ok(checkFor('qce',pdf(1),{blind:true}).includes('anon.metadata'));
 assert.ok(!checkFor('qce',pdf(1)).includes('anon.metadata'));
});
test('overall PDF limits respect the page override',()=>{
 for(const v of Object.values(venues).filter(v=>v.total)){
   const doc=pdf(v.total);
   doc.pages[v.limit].text='References\n[1] Example';
   assert.ok(!checkFor(v.id,doc).includes('layout.total'));
   doc.pages.push({text:'[2] Another'});
   const result=checkFor(v.id,doc);
   assert.ok(result.includes('layout.total'));
   assert.ok(!result.includes('layout.limit'));
   for(const setting of [{limit:0},{limit:12}]){
     assert.ok(!checkFor(v.id,doc,setting).includes('layout.total'));
   }
 }
});
test('exempt end sections preserve anonymity checks and follow the venue',()=>{
 const doc=pdf(9);
 doc.pages[8].text='7 Limitations\nme@example.org\nReferences\n[1] An example';
 const arr=checkFor('acl',doc);
 assert.ok(arr.includes('anon.email'));
 assert.ok(!arr.includes('layout.limit'));
 doc.pages[8].text='7 Limitations\n'+'long content '.repeat(20);
 assert.ok(checkFor('corl',doc).includes('layout.limit'));
});
test('venue-specific paper size and full author list checks',()=>{
 const doc=pdf(1,'References\n[1] Smith et al.',[595,842]);
 const hpca=checkFor('hpca',doc);
 assert.ok(hpca.includes('layout.letter'));
 assert.ok(hpca.includes('ref.style'));
 assert.ok(!checkFor('eurosys27',doc).includes('layout.letter'));
 assert.ok(!checkFor('acl',doc).includes('ref.style'));
});
test('each stage has independent limits, localized labels, notes and guidance',()=>{
 for(const v of Object.values(venues)){
   const stages=Object.keys(v.stages);
   assert.deepEqual(stages,v.stages.revision?['initial','revision','final']:['initial','final']);
   if(!v.stages.revision)assert.throws(()=>check([],{venue:v.id,stage:'revision'}),/initial or final/);
   for(const [stage,rule] of Object.entries(v.stages)){
     const opts={stage,venue:v.id};
     const r=check([pdf(1)],opts);
     assert.equal(r.blind,rule.blind);
     assert.equal(r.limit,rule.limit);
     assert.equal(r.total,rule.total);
     assert.equal(new URL(rule.url).protocol,'https:');
     assert.ok(rule.note&&rule.zhNote&&rule.label&&rule.zhLabel);
     if(rule.limit){
       const offset=rule.frontPages||0;
       assert.ok(!checkFor(v.id,pdf(offset+rule.limit),opts).includes('layout.limit'));
       assert.ok(checkFor(v.id,pdf(offset+rule.limit+1),opts).includes('layout.limit'));
     }
     if(rule.total){
       assert.ok(!checkFor(v.id,pdf(rule.total),opts).includes('layout.total'));
       assert.ok(checkFor(v.id,pdf(rule.total+1),opts).includes('layout.total'));
     }
     if(!rule.limit&&!rule.total)assert.ok(r.warnings.some(w=>w.startsWith('No page cap')));
     const custom=check([pdf(2+(rule.frontPages||0))],{...opts,limit:1,blind:!r.blind});
     assert.equal(custom.total,null);
     assert.equal(custom.blind,!r.blind);
     assert.ok(custom.issues.some(i=>i.id==='layout.limit'));
   }
 }
});
test('separates response-only cycles, full-text revisions and camera-ready rules',()=>{
 const limits=id=>Object.values(venues[id].stages).map(s=>s.limit);
 assert.deepEqual(limits('icml26'),[8,9]);
 assert.deepEqual(limits('neurips'),[9,10]);
 assert.deepEqual(limits('iclr26'),[9,10,10]);
 assert.deepEqual(limits('asplos26'),[11,13,13]);
 assert.deepEqual(limits('acl-short'),[4,4,5]);
 assert.deepEqual(limits('osdi'),[12,14]);
 assert.deepEqual(limits('isca26'),[11,null,13]);
 assert.deepEqual(limits('isca'),[11,null,12]);
 const onlyTotal=check([pdf(20)],{venue:'usenixsec',stage:'final'});
 assert.equal(onlyTotal.total,20);
 assert.ok(!onlyTotal.issues.some(i=>i.id==='layout.limit'));
 const f=pdf(10);
 f.pages[9].text='References\n[1] Example';
 const summary=check([f],{venue:'icml26',stage:'final'});
 assert.deepEqual(summary.pageCounts,[{file:f.name,body:9,pages:10,boundaryFound:true}]);
 assert.ok(!summary.issues.some(i=>i.id==='layout.limit'));
});
test('final checks flag review placeholders but respect explicit anonymity',()=>{
 const f=pdf(1,'A Title\nAnonymous Authors\nAbstract\nExample');
 const source={name:'main.tex',kind:'tex',text:'\\documentclass[sigconf,anonymous]{acmart}\n\\author{Anonymous}'};
 const ids=(opts,doc=f,tex=source)=>check([doc,tex],opts).issues.map(i=>i.id).filter(k=>k.startsWith('final.'));
 assert.deepEqual(ids({stage:'final'}),['final.placeholder','final.template','final.placeholder']);
 assert.deepEqual(ids({stage:'initial'}),[]);
 assert.deepEqual(ids({stage:'final',blind:true}),[]);
 assert.deepEqual(ids({stage:'final'},pdf(1,'Anonymous protocols\nAbstract\nAnonymous Authors'),
   {...source,text:'\\documentclass[anonymous=false]{acmart}\n\\author{Morgan}'}),[]);
});

test('KDD resubmission excludes a change summary but keeps physical page numbers',()=>{
 const f=pdf(10);
 f.pages[0].text='Summary of changes';
 const opts={venue:'kdd',stage:'revision'};
 const result=check([f],opts);
 assert.equal(result.pageCounts[0].body,9);
 assert.equal(result.issues.find(i=>i.id==='layout.limit').page,10);
 assert.ok(!result.issues.some(i=>i.id==='layout.summary'));
 f.pages.shift();
 assert.ok(check([f],opts).issues.some(i=>i.id==='layout.summary'));
 assert.ok(!check([f],{venue:'kdd'}).issues.some(i=>i.id==='layout.summary'));
});
