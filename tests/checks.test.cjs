const {test}=require('node:test');
const assert=require('node:assert/strict');
const {check,venues}=require('../papercheck/web/checks.js');
const simple=(kind,text)=>({name:'demo.'+kind,kind,text});
const tex=s=>simple('tex',s);
const pdf=(text='Anonymous',metadata={})=>({kind:'pdf',name:'demo.pdf',metadata,pages:[{text}]});
const ids=(files,o)=>check(files,o).issues.map(i=>i.id);
test('anonymous placeholders and LaTeX comments',()=>{
 assert.deepEqual(ids([tex('\\author{Anonymous Authors}\n% \\email{test@example.org}')]),[]);
 assert.deepEqual(ids([pdf('Anonymous',{Author:'Anonymous',Creator:'LaTeX'})]),[]);
 assert.ok(ids([pdf('Anonymous',{'dc:creator':['Morgan Example']})]).includes('anon.metadata'));
});
test('stage, manual overrides and named profiles',()=>{
 const f=[pdf('m@example.org',{Author:'Morgan'})];
 assert.equal(ids(f,{venue:'isca26'}).length,2);
 assert.deepEqual(ids(f,{stage:'final'}),[]);
 assert.deepEqual(ids(f,{venue:'qce'}),[]);
 assert.equal(ids(f,{venue:'qce',blind:true}).length,2);
 assert.throws(()=>check(f,{venue:'invented'}));
 assert.ok(Object.keys(venues).length>=14);
});
test('affiliation, self-cite and URL review',()=>{
 const issues=ids([pdf('Example University\nOur previous work [2].\nhttps://github.com/lab/code\nfunded by a grant')]);
 for(const id of ['institution','selfcite','link','funding'])assert.ok(issues.includes('anon.'+id));
 assert.deepEqual(ids([pdf('References\n[1] University of Example, m@example.org')]),[]);
});
test('unknown keys are not diagnosed without a database',()=>{
 const out=check([tex('\\cite{abc}')]);assert.equal(out.issues.length,0);assert.ok(out.warnings.length);
});
test('cross-file references, duplicate keys and dangling citations',()=>{
 const f=[tex('\\citep[see]{x,y}\n\\ref{fig:ok}'),tex('\\label{fig:ok}'),simple('bib','@book{x,title={Book}}\n@book{x,title={Book}}\n@book{z,title={Spare}}')];
 const set=ids(f);
 for(const id of ['ref.duplicate','ref.unused','ref.missing','ref.sameWork'])assert.ok(set.includes(id));
 assert.ok(!set.includes('ref.target'));
});
test('CSV comparisons preserve units and rounding',()=>{
 const csv=s=>simple('csv','metric,value\n"D2 AP",'+s);
 assert.deepEqual(ids([tex('D2 AP = 0.41'),csv('0.410')]),[]);
 assert.deepEqual(ids([tex('D2 AP = 0.41'),csv('0.412')],{tolerance:.003}),[]);
 assert.deepEqual(ids([tex('D2 AP & 0.41 \\\\'),csv('0.412')]),['data.conflict']);
 assert.deepEqual(ids([tex('D2 AP = 41\\%'),csv('0.41')]),[]);
 assert.ok(ids([tex('M/D2/AP = 0.400'),simple('csv','metric,value\nM/D2/AP,0.421')]).includes('data.conflict'));
});
test('PDF boundary, numerical citations and figures',()=>{
 const f=pdf('See [1–3].\nFigure 1. Score');f.pages.push({text:'References\n[1] A\n[2] B'});
 const list=ids([f],{limit:1});
 assert.ok(!list.includes('layout.limit'));
 assert.ok(list.includes('ref.missingNumber'));assert.ok(list.includes('ref.unmentioned'));
 f.pages[1].text='More content';assert.ok(ids([f],{limit:1}).includes('layout.limit'));
});
test('text, build and label diagnostics',()=>{
 assert.ok(ids([simple('log','Overfull \\hbox 29pt')]).includes('latex.build'));
 assert.ok(ids([tex('QPU vs QPU')]).includes('text.acronym'));
 assert.deepEqual(ids([tex('quantum processing unit (QPU). The QPU')]),[]);
 assert.ok(ids([tex('\\ref{missing}')]).includes('ref.target'));
 assert.ok(ids([pdf('□')]).includes('layout.glyph'));
 assert.ok(ids([pdf('')]).includes('pdf.noText'));
});
test('source-only identity hints stay review-level',()=>{
 const f=tex('\\author{A. Example}');assert.equal(check([f]).issues[0].level,'review');
 assert.deepEqual(ids([f],{blind:false}),[]);
});
