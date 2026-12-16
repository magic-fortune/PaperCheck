// Keep published conference and stage references in sync with the offline catalogue.
const path=require('node:path');
const fs=require('node:fs');
const venues=require('../papercheck/web/venues.js');
const file=path.join(__dirname,'..','docs','VENUES.md');
const rows=[
 '# PaperCheck conference profiles · 投稿会议',
 '',
 'Use the guide for your edition and track. Numbers are estimated body limits. Parentheses give the total PDF cap. A dash means no separate manuscript stage is offered in this profile. “Check” means the stage is available without a verified page preset. Click the stage to open its source. Check the decision letter for revision eligibility.',
 '',
 '数字表示正文页数上限，括号内为整份 PDF 上限。横线表示此配置不提供该阶段。需核对表示该阶段可选，页数上限请按通知设置。点击阶段可查看对应官方来源。受邀修订的资格以决定信为准。',
 '',
 'The anonymity column applies to initial submission and revision. Camera-ready defaults to named authors. Manual overrides replace the presets. The page count is an estimate.',
 '',
 '匿名列对应初稿与修订阶段。终稿默认允许署名。手动设置正文页数时会替换两个上限，填 0 关闭页数检查。',
 '',
];
function cell(rule,revision=false){
 if(!rule)return '—';
 const pages=[rule.limit,rule.total?'('+rule.total+')':null].filter(Boolean).join(' ')||'Check · 需核对';
 const label=revision?rule.label+' · '+rule.zhLabel+' '+pages:pages;
 return '['+label+']('+rule.url+')';
}
let group;
for(const v of Object.values(venues)){
 if(group!==v.category){
   if(group)rows.push('');
   group=v.category;
   rows.push('## '+group+' · '+v.categoryZh,'',
     '| CLI ID | Conference · 会议 | Anonymous · 匿名 | Initial · 初稿 | Revision · 修订 | Final · 终稿 | Notes · 说明 |',
     '| --- | --- | --- | --- | --- | --- | --- |');
 }
 const {initial,revision,final}=v.stages;
 const notes=[v.note,v.zhNote,v.paper,v.extra?'[More · 补充说明]('+v.extra+')':''].filter(Boolean).join(' ');
 const fields=[String.fromCharCode(96)+v.id+String.fromCharCode(96),'['+v.name+']('+v.url+')',v.blind?'On · 开':'Off · 关',cell(initial),cell(revision,true),cell(final),notes];
 rows.push('| '+fields.join(' | ')+' |');
}
const output=rows.join('\n')+'\n';
if(process.argv.includes('--check')){
 if(fs.readFileSync(file,'utf8')!==output)throw Error('Run node tools/venues.cjs to refresh docs/VENUES.md');
}else fs.writeFileSync(file,output);
