'use strict';
const vscode=require('vscode');
const {execFile}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const root=fs.existsSync(path.join(__dirname,'core'))?path.join(__dirname,'core'):path.join(__dirname,'..','papercheck','web');
const {check,venues,DEFAULT_VENUE}=require(path.join(root,'checks.js'));
const levels={error:vscode.DiagnosticSeverity.Error,review:vscode.DiagnosticSeverity.Warning,info:vscode.DiagnosticSeverity.Information};
const extensions=['tex','bib','cls','sty','log','pdf','csv','md','txt','png','jpg','jpeg','webp'];
const w=vscode.window;

function cli(paths,opts,args){
 if(!vscode.workspace.isTrusted)throw Error('Python checks require a trusted workspace.');
 const python=vscode.workspace.getConfiguration('papercheck').get('python','python3');
 const params=['-I','-m','papercheck','check','--json','--fail-on','never','--venue',opts.venue,'--stage',opts.stage];
 for(const name of opts.names)params.push('--name='+name);
 params.push(...args,'--',...paths);
 return new Promise((resolve,reject)=>execFile(python,params,{timeout:180000,cwd:__dirname,maxBuffer:8*1024*1024,windowsHide:true},(error,stdout,stderr)=>{
    if(error)return reject(Error((stderr||'Python unavailable').slice(0,400)+' · Install papercheck-local and Node or open the offline dashboard.'));
    try{resolve(JSON.parse(stdout))}catch{reject(Error('Invalid CLI output'))}
 }));
}
async function aiOptions(){
 const provider=await w.showQuickPick(['ollama','openai','claude','deepseek','custom'],{title:'PaperCheck · Optional model provider'});
 if(!provider)return;
 const model=await w.showInputBox({prompt:'Model ID for '+provider});
 if(!model)return;
 const task=await w.showQuickPick(['Check identity and claims','Simulate a reviewer']);
 if(!task)return;
 const args=['--ai',provider,'--model='+model];
 if(task.startsWith('Simulate'))args.push('--reviewer');
 let dest=provider;
 if(provider==='custom'){
   dest=await w.showInputBox({prompt:'Full HTTPS chat completions URL. Put credentials in PAPERCHECK_API_KEY.'});
   if(!dest)return;
   args.push('--endpoint='+dest);
 }
 const local=provider==='ollama';
 if(!local)args.push('--allow-remote');
 const ok=await w.showWarningMessage('Share up to the first 14,000 characters of this file with '+(local?'Ollama on 127.0.0.1':dest)+'? This may expose unpublished research and identifying data. Use a local-only model for confidential work.',{modal:true},'Run once');
 return ok?args:undefined;
}

function activate(context){
 const diag=vscode.languages.createDiagnosticCollection('papercheck');
 const out=w.createOutputChannel('PaperCheck');
 context.subscriptions.push(diag,out);
 const bind=(id,fn)=>context.subscriptions.push(vscode.commands.registerCommand('papercheck.'+id,async(...args)=>{
   try{await fn(...args)}catch(err){w.showErrorMessage('PaperCheck · '+err.message)}
 }));
 const settings=()=>({venue:context.workspaceState.get('venue',DEFAULT_VENUE),stage:context.workspaceState.get('stage','initial'),names:vscode.workspace.getConfiguration('papercheck').get('names',[])});
 async function run(uris,extra=[]){
   if(!uris?.length)return;
   const opts=settings(), binary=uris.some(u=>/\.(pdf|jpe?g|webp|png)$/i.test(u.fsPath));
   if(!Object.hasOwn(venues,opts.venue))throw Error('Saved profile unavailable. Run PaperCheck: Select Conference and Stage to choose a conference.');
   if(!Object.hasOwn(venues[opts.venue].stages,opts.stage))
     throw Error('Saved stage unavailable for '+venues[opts.venue].name+'. Run PaperCheck: Select Conference and Stage.');
   const useCLI=binary||extra.length;
   const inputs=[];
   for(const uri of uris){
     const ext=path.extname(uri.fsPath).slice(1).toLowerCase();
     if(!extensions.includes(ext)||uri.scheme!=='file')throw Error('Select supported local manuscript files');
     const file=await vscode.workspace.fs.stat(uri);
     if(file.type&vscode.FileType.Directory||file.size>64*1024*1024)throw Error('Choose individual files up to 64 MiB');
     const doc=vscode.workspace.textDocuments.find(d=>d.uri.toString()===uri.toString());
     if(useCLI&&doc?.isDirty)throw Error('Save changes before a PDF batch or model review.');
     if(!useCLI)inputs.push({name:uri.fsPath,kind:['sty','cls'].includes(ext)?'tex':ext,
       text:doc?.getText()??Buffer.from(await vscode.workspace.fs.readFile(uri)).toString('utf8')});
   }
   const report=await w.withProgress({location:vscode.ProgressLocation.Notification,title:'PaperCheck · '+venues[opts.venue].name},async()=>useCLI?cli(uris.map(u=>u.fsPath),opts,extra):check(inputs,opts));
   diag.clear();out.clear();
   out.appendLine(report.venue.name+' · '+report.stage+' · '+(report.blind?'Anonymous':'Named')+' · '+report.issues.length+' findings');
   const groups=new Map();
   for(const item of report.issues){
     const uri=uris.find(u=>u.fsPath===item.file);
     const msg=(item.page?'Page '+item.page+' · ':'')+item.title+'  '+(item.detail||'');
     out.appendLine('['+item.level+'] '+item.file+(item.line?':'+item.line:'')+' · '+msg);
     if(!uri||item.page)continue;
     const i=Math.max(0,(item.line||1)-1);
     const d=new vscode.Diagnostic(new vscode.Range(i,0,i,1),msg,levels[item.level]);
     d.source='PaperCheck';d.code=item.id;
     if(!groups.has(uri))groups.set(uri,[]);
     groups.get(uri).push(d);
   }
   for(const [uri,items] of groups)diag.set(uri,items);
   report.warnings.forEach(note=>out.appendLine('Coverage · '+note));
   out.show(true);
 }
 bind('profile',async()=>{
   const p=await w.showQuickPick(Object.values(venues).map(v=>({
     label:v.name,id:v.id,
     description:[v.id,v.category,v.blind?'Anonymous':'Named',v.limit?v.limit+' pages':null].filter(Boolean).join(' · '),
     detail:v.note
   })),{title:'Conference and edition',matchOnDescription:true,placeHolder:'Search by conference, field or year'});
   if(!p)return;
   const choices=Object.entries(venues[p.id].stages).map(([id,r])=>({
     id,label:r.label,detail:r.note,
     description:[r.blind?'Anonymous':'Named',r.limit?r.limit+' body pages':null,
       r.total?r.total+' total pages':null,!r.limit&&!r.total?'Check page limit':null].filter(Boolean).join(' · ')
   }));
   const stage=await w.showQuickPick(choices,{title:p.label+' · Manuscript stage'});
   if(!stage)return;
   await context.workspaceState.update('venue',p.id);await context.workspaceState.update('stage',stage.id);
   diag.clear();out.clear();
   w.showInformationMessage(p.label+' · '+stage.label+' · '+stage.description);
 });
 bind('check',async uri=>{
   const file=uri||w.activeTextEditor?.document.uri;
   if(!file)throw Error('Select a source or right-click a PDF in Explorer.');
   await run([file]);
 });
 bind('batch',async()=>run(await w.showOpenDialog({canSelectMany:true,filters:{Manuscripts:extensions},title:'Select manuscript, references, log and figures'})));
 bind('model',async()=>{
   const file=w.activeTextEditor?.document.uri;
   if(!file)throw Error('Open a manuscript file first.');
   const args=await aiOptions();if(args)await run([file],args);
 });
 bind('open',async()=>{
    const file=path.join(__dirname,'PaperCheck.html');
    const url=fs.existsSync(file)?file:path.join(__dirname,'../dist/PaperCheck.html');
    if(!await vscode.env.openExternal(vscode.Uri.file(url)))throw Error('Open PaperCheck.html in your browser');
 });
 bind('clear',()=>{diag.clear();out.clear()});
}
exports.activate=activate;
