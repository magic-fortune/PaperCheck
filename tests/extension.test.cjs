const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
test('Chrome toolbar opens packaged dashboard without site permissions',()=>{
 const manifest=require('../chrome/manifest.json');
 assert.equal(manifest.manifest_version,3);
 assert.equal(manifest.host_permissions,undefined);
 let click,opened;
 const chrome={runtime:{getURL:u=>'internal/'+u},tabs:{create:o=>{opened=o.url}},action:{onClicked:{addListener:fn=>{click=fn}}}};
 vm.runInNewContext(fs.readFileSync('./chrome/worker.js','utf8'),{chrome});
 click();assert.equal(opened,'internal/index.html');
});
test('VS Code commands register and diagnose unsaved local TeX without Python',async()=>{
 const manifest=require('../vscode/package.json'),bind={},m={},file={fsPath:'test.tex',scheme:'file'};
 let diagnostics=[];
 const lines=[];
 const vscode={
   languages:{createDiagnosticCollection:()=>({clear(){diagnostics=[]},set(u,items){diagnostics.push(...items)}})},
   workspace:{getConfiguration:()=>({get:()=>[]}),fs:{stat:async()=>({type:1,size:100})},
     textDocuments:[{uri:file,getText:()=>'\\\\author{Author}\n\\\\ref{fig:missing}'.replaceAll('\\\\','\\')}]},
   window:{createOutputChannel:()=>({clear(){},show(){},appendLine:s=>lines.push(s)}),showErrorMessage:assert.fail,
     withProgress:(o,fn)=>fn(),activeTextEditor:{document:{uri:file}}},
   commands:{registerCommand:(k,fn)=>{bind[k]=fn}},
   ProgressLocation:{Notification:1},FileType:{Directory:2},
   DiagnosticSeverity:{Warning:1,Error:0,Information:2},
   Diagnostic:class {},Range:class {}
 };
 vm.runInNewContext(fs.readFileSync('./vscode/extension.js','utf8'),{
   __dirname:path.resolve('vscode'),exports:m,require:k=>k==='vscode'?vscode:require(k),Buffer
 });
 const saved={};
 m.activate({subscriptions:[],workspaceState:{get:(k,d)=>saved[k]??d,update:(k,v)=>{saved[k]=v}}});
 assert.equal(Object.keys(bind).length,manifest.contributes.commands.length);
 await bind['papercheck.check']();
 assert.deepEqual(diagnostics.map(d=>d.code),['anon.tex','ref.target']);
 assert.ok(lines.length>=3);
 await bind['papercheck.clear']();
 assert.equal(diagnostics.length,0);
 assert.match(lines[0],/ISCA 2026/);
 const stages=[];
 let target='icml26';
 vscode.window.showInformationMessage=()=>{};
 vscode.window.showQuickPick=async choices=>{
   if(choices.some(x=>x.id===target))return choices.find(x=>x.id===target);
   stages.push(Array.from(choices,c=>c.id));
   return choices[1];
 };
 await bind['papercheck.profile']();
 assert.deepEqual(stages[0],['initial','final']);
 assert.deepEqual(saved,{venue:'icml26',stage:'final'});
 target='iclr26';
 await bind['papercheck.profile']();
 assert.deepEqual(stages[1],['initial','revision','final']);
 assert.deepEqual(saved,{venue:'iclr26',stage:'revision'});
 saved.venue='icml26';
 let warning;
 vscode.window.showErrorMessage=s=>{warning=s};
 await bind['papercheck.check']();
 assert.match(warning,/Saved stage unavailable.*Select Conference/);
 saved.venue='taco';
 await bind['papercheck.check']();
 assert.match(warning,/Saved profile unavailable.*Select Conference/);
 assert.equal(diagnostics.length,0);
});
