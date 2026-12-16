// Official guidance is linked per profile. Top-level limits describe initial submissions.
// Conference IDs stay pinned to their original edition for saved settings and CI.
(function (root) {
  'use strict';
  const venues = {};
  const checked = '2026-12-16';
  function group(category, categoryZh, keywords, rows) {
    for (const [id, name, limit, url, note, zhNote, settings] of rows) {
      if (venues[id]) throw Error('Duplicate venue ID ' + id);
      const {aliases = '', ...rules} = settings;
      venues[id] = {id, name, category, categoryZh, blind:true, limit, url, note,
        zhNote, checked:url ? checked : null, aliases:(aliases+' '+keywords).trim(), ...rules};
    }
  }

  group('Systems & networking', '系统与网络', 'OS operating systems 操作系统 network', [
    ["eurosys27", "EuroSys 2027", 12,
      "https://2027.eurosys.org/cfp.html",
      "Technical content only. Upload supplementary material separately. A4 or US Letter.",
      "技术内容限 12 页，可用 A4 或 US Letter。补充材料单独上传。", {}],
    ["eurosys26", "EuroSys 2026", 12,
      "https://2026.eurosys.org/cfp.html",
      "Count appendices in the submission. References are extra. A4 or US Letter.",
      "附录计入正文，参考文献另计。可用 A4 或 US Letter。", {}],
    ["osdi", "OSDI 2026", 12,
      "https://www.usenix.org/conference/osdi26/call-for-papers",
      "Research papers. Use an anonymous system name. References are extra.",
      "研究论文须匿名处理系统名称。参考文献另计。", {"paper":"US Letter","aliases":"USENIX"}],
    ["sosp", "SOSP 2026", 12,
      "https://sigops.org/s/conferences/sosp/2026/cfp.html",
      "Technical content including tables and figures. References are extra. A4 or US Letter.",
      "图表计入正文，参考文献另计。可用 A4 或 US Letter。", {"aliases":"ACM"}],
    ["nsdi", "NSDI 2026", 12,
      "https://www.usenix.org/conference/nsdi26/call-for-papers",
      "Research track. Count footnotes and figures. References and supplementary appendices are extra.",
      "研究方向。脚注和图表计入正文，参考文献和补充附录另计。", {"paper":"US Letter","aliases":"USENIX"}],
    ["fast", "FAST 2026 · Long", 12,
      "https://www.usenix.org/conference/fast26/call-for-papers",
      "References are extra. Use a separate anonymous PDF for supplements.",
      "参考文献另计。补充材料需单独提交匿名 PDF。", {"paper":"US Letter","aliases":"USENIX storage 存储 长文"}],
    ["fast-short", "FAST 2026 · Short", 6,
      "https://www.usenix.org/conference/fast26/call-for-papers",
      "References are extra. Use a separate anonymous PDF for supplements.",
      "参考文献另计。补充材料需单独提交匿名 PDF。", {"paper":"US Letter","aliases":"USENIX storage 存储 短文"}],
    ["sigcomm", "SIGCOMM 2026", 12,
      "https://conferences.sigcomm.org/sigcomm/2026/submission/",
      "Main track. Exclude references and appendices. Put the paper number in the author block.",
      "主会论文。参考文献和附录另计，作者栏填写稿件编号。", {"paper":"US Letter","aliases":"ACM"}],
    ["mlsys", "MLSys 2026", 10,
      "https://mlsys.org/Conferences/2026/CallForPapers",
      "Research track. Two columns, references excluded. Industrial submissions have different anonymity rules.",
      "研究方向，双栏排版，参考文献另计。产业方向的匿名要求另行核对。", {"aliases":"machine learning 机器学习 AI"}],
  ]);

  group('Architecture & HPC', '体系结构与高性能计算', 'architecture HPC 硬件 计算机体系结构', [
    ["isca26", "ISCA 2026", 11,
      "https://www.iscaconf.org/isca2026/submit/guidelines.html",
      "References are extra. List all authors in each reference.",
      "参考文献另计，每条参考文献需列出全部作者。", {"paper":"US Letter","fullAuthors":true,"aliases":"IEEE ACM"}],
    ["micro26", "MICRO 2026", 11,
      "https://www.microarch.org/micro59/submit/guidelines.php",
      "References are extra. List all authors in each reference.",
      "参考文献另计，每条参考文献需列出全部作者。", {"paper":"US Letter","fullAuthors":true,"aliases":"IEEE ACM"}],
    ["hpca", "HPCA 2026", 11,
      "https://hpca-conf.org/2026/wp-content/uploads/2025/07/sample_paper.pdf",
      "References are extra. List all authors in each reference.",
      "参考文献另计，每条参考文献需列出全部作者。", {"paper":"US Letter","fullAuthors":true,"aliases":"IEEE ACM"}],
    ["asplos26", "ASPLOS 2026", 11,
      "https://www.asplos-conference.org/asplos2026/cfp/index.html",
      "Exclude references and supplementary appendices.",
      "参考文献和补充附录另计。", {"paper":"US Letter","aliases":"ACM"}],
    ["sc", "SC 2026", 10,
      "https://sc26.supercomputing.org/program/papers/",
      "Technical paper only. Bibliography, checklist and AD/AE appendices are extra. Check artifact anonymity separately.",
      "仅检查技术论文。参考文献、检查清单与 AD/AE 附录另计，附录的匿名规则需单独核对。", {"paper":"US Letter","aliases":"SC26 supercomputing 超算 IEEE ACM"}],
    ["dac", "DAC 2026", 6,
      "https://dac.com/2026/research-manuscript-submissions",
      "Research manuscript. One extra page for references only.",
      "研究论文。可额外使用 1 页，仅限参考文献。", {"total":7,"aliases":"设计自动化 EDA"}],
  ]);

  group('Machine learning & AI', '机器学习与人工智能', 'AI ML 深度学习', [
    ["neurips", "NeurIPS 2026", 9,
      "https://neurips.cc/Conferences/2026/CallForPapers",
      "Main track. Check appendix and checklist rules.",
      "主会正文。附录和清单要求需另外核对。", {}],
    ["aaai", "AAAI 2026", 7,
      "https://aaai.org/conference/aaai/aaai-26/submission-instructions/",
      "Technical content excluding references and checklist",
      "技术正文。参考文献和复现清单另计。", {"paper":"US Letter"}],
    ["iclr26", "ICLR 2026", 9,
      "https://iclr.cc/Conferences/2026/AuthorGuide",
      "Exclude references and appendices.",
      "参考文献和附录另计。", {}],
    ["icml26", "ICML 2026", 8,
      "https://icml.cc/Conferences/2026/AuthorInstructions",
      "Main body only. Include the references and appendices in the same PDF.",
      "正文以外的参考文献和附录不计页数，与正文合并为一份 PDF。", {}],
    ["aistats", "AISTATS 2026", 8,
      "https://virtual.aistats.org/Conferences/2026/CallForPapers",
      "Exclude references, reproducibility checklist and appendices.",
      "参考文献、可复现性清单和附录另计。", {"aliases":"statistics 统计"}],
    ["uai", "UAI 2026", 8,
      "https://www.auai.org/uai2026/submission_instructions",
      "One PDF. References and appendices are extra. Anonymize supplementary material too.",
      "合并为一份 PDF。参考文献与附录另计，补充材料也需匿名。", {}],
    ["ijcai", "IJCAI-ECAI 2026", 7,
      "https://2026.ijcai.org/ijcai-ecai-2026-call-for-papers-main-track/",
      "Main track. Up to two additional pages for references. Check ethics statement placement.",
      "主会论文。参考文献最多额外 2 页，注意伦理声明的位置。", {"total":9}],
    ["corl", "CoRL 2026", 8,
      "https://2026.corl.org/contributions/instruction-for-authors",
      "Include the limitations section in the body. Exclude acknowledgements, references and appendix.",
      "局限性章节计入正文。致谢、参考文献和附录另计。", {"aliases":"robot learning 机器人"}],
  ]);

  group('Vision & language', '计算机视觉与自然语言处理', 'AI', [
    ["cvpr26", "CVPR 2026", 8,
      "https://cvpr.thecvf.com/Conferences/2026/AuthorGuidelines",
      "Figures and tables count toward the limit. Only cited references may follow.",
      "图表计入正文，额外页面仅限已引用的参考文献。", {"aliases":"computer vision CV 视觉"}],
    ["eccv", "ECCV 2026", 14,
      "https://eccv.ecva.net/Conferences/2026/SubmissionPolicies",
      "Figures and tables count toward the limit. Only cited references may follow.",
      "图表计入正文，额外页面仅限已引用的参考文献。", {"aliases":"computer vision CV 视觉"}],
    ["iccv", "ICCV 2025", 8,
      "https://iccv.thecvf.com/Conferences/2025/AuthorGuidelines",
      "Figures and tables count toward the limit. Only cited references may follow.",
      "图表计入正文，额外页面仅限已引用的参考文献。", {"aliases":"computer vision CV 视觉"}],
    ["acl", "ACL 2026 · Long", 8,
      "https://2026.aclweb.org/calls/main_conference_papers/",
      "ARR content limit. Check the exemptions for limitations, ethics and references.",
      "按 ARR 正文上限估算。局限性、伦理声明与参考文献的豁免条件请按指南核对。", {"aliases":"ARR NLP 自然语言处理 长文","bodyEnd":["limitations","ethical considerations"],"extra":"https://aclrollingreview.org/cfp"}],
    ["acl-short", "ACL 2026 · Short", 4,
      "https://2026.aclweb.org/calls/main_conference_papers/",
      "ARR content limit. Check the exemptions for limitations, ethics and references.",
      "按 ARR 正文上限估算。局限性、伦理声明与参考文献的豁免条件请按指南核对。", {"aliases":"ARR NLP 自然语言处理 短文","bodyEnd":["limitations","ethical considerations"],"extra":"https://aclrollingreview.org/cfp"}],
    ["emnlp", "EMNLP 2026 · Long", 8,
      "https://2026.emnlp.org/calls/main_conference_papers/",
      "ARR content limit. Check the exemptions for limitations, ethics and references.",
      "按 ARR 正文上限估算。局限性、伦理声明与参考文献的豁免条件请按指南核对。", {"aliases":"ARR NLP 自然语言处理 长文","bodyEnd":["limitations","ethical considerations"],"extra":"https://aclrollingreview.org/cfp"}],
    ["emnlp-short", "EMNLP 2026 · Short", 4,
      "https://2026.emnlp.org/calls/main_conference_papers/",
      "ARR content limit. Check the exemptions for limitations, ethics and references.",
      "按 ARR 正文上限估算。局限性、伦理声明与参考文献的豁免条件请按指南核对。", {"aliases":"ARR NLP 自然语言处理 短文","bodyEnd":["limitations","ethical considerations"],"extra":"https://aclrollingreview.org/cfp"}],
  ]);

  group('Data & software', '数据与软件工程', '', [
    ["kdd", "KDD 2026", 8,
      "https://kdd2026.kdd.org/research-track-call-for-papers/",
      "Research track, fresh submissions. Exclude references and appendix. Check the change summary for resubmissions.",
      "研究方向首次投稿。参考文献和附录另计，重投时请核对修改说明页。", {"aliases":"ACM SIGKDD data mining 数据挖掘"}],
    ["sigmod", "SIGMOD 2026", 12,
      "https://2026.sigmod.org/calls_papers_sigmod_research.shtml",
      "Research track. References are extra. Upload any permitted appendix separately.",
      "研究方向。参考文献另计，获准提交的附录需单独上传。", {"aliases":"ACM database 数据库"}],
    ["icse", "ICSE 2026", 10,
      "https://conf.researchr.org/track/icse-2026/icse-2026-research-track",
      "Research track. Appendices count toward the main limit. Up to two extra reference pages.",
      "研究方向。附录计入正文，参考文献最多额外 2 页。", {"total":12,"aliases":"软件工程 software engineering"}],
  ]);

  group('Security & privacy', '安全与隐私', '安全 security privacy', [
    ["usenixsec", "USENIX Security 2026", 13,
      "https://www.usenix.org/conference/usenixsecurity26/call-for-papers",
      "Body only. Check the required Ethical Considerations and Open Science appendices separately (one page each).",
      "仅计算正文。请分别核对必需的伦理说明和开放科学附录，每项最多 1 页。", {"paper":"US Letter","aliases":"USENIXSEC SEC26","bodyEnd":["ethical considerations","open science"]}],
    ["ccs", "ACM CCS 2026", 12,
      "https://www.sigsac.org/ccs/CCS2026/call-for/call-for-papers.html",
      "Exclude bibliography, marked appendices and supplementary materials. Check the Open Science appendix.",
      "参考文献、标明的附录与补充材料另计。请核对开放科学附录。", {"bodyEnd":["open science"]}],
    ["ndss", "NDSS 2026", 13,
      "https://www.ndss-symposium.org/ndss2026/submissions/call-for-papers/",
      "Technical papers. Exclude Ethics Considerations, references and appendices.",
      "技术论文。伦理说明、参考文献和附录另计。", {"paper":"US Letter","bodyEnd":["ethics considerations"]}],
  ]);

  group('Quantum computing', '量子计算', '量子 quantum', [
    ["qce", "IEEE QCE 2026 · Full", 10,
      "https://qce.quantum.ieee.org/2026/call-for-technical-papers/",
      "8–10 pages including appendices. Check the lower bound manually. Reviewers can see the authors.",
      "正文含附录共 8–10 页，下限需人工核对。审稿人可见作者署名。", {"blind":false,"total":12,"aliases":"Quantum Week QCE26 长文","extra":"https://qce.quantum.ieee.org/2026/wp-content/uploads/sites/13/2026/02/QCE26-Guidelines-Technical-Paper-Reviewing-V55-c.pdf#page=2"}],
    ["qce-short", "IEEE QCE 2026 · Short", 6,
      "https://qce.quantum.ieee.org/2026/call-for-technical-papers/",
      "4–6 pages including appendices. Check the lower bound manually. Reviewers can see the authors.",
      "正文含附录共 4–6 页，下限需人工核对。审稿人可见作者署名。", {"blind":false,"total":7,"aliases":"Quantum Week QCE26 短文","extra":"https://qce.quantum.ieee.org/2026/wp-content/uploads/sites/13/2026/02/QCE26-Guidelines-Technical-Paper-Reviewing-V55-c.pdf#page=2"}],
  ]);

  group('Earlier editions', '往届规则', '旧版 legacy', [
    ["iclr", "ICLR 2025", 10,
      "https://iclr.cc/Conferences/2025/AuthorGuide",
      "Main text. Check exemptions for ethics and reproducibility.",
      "正文页数估算。请另行确认伦理和可复现性说明的豁免条件。", {"aliases":"AI 机器学习"}],
    ["icml", "ICML 2025", 8,
      "https://icml.cc/Conferences/2025/AuthorInstructions",
      "Main body excluding references and appendices",
      "仅正文，不计参考文献和附录。", {"aliases":"AI 机器学习"}],
    ["cvpr", "CVPR 2025", 8,
      "https://cvpr.thecvf.com/Conferences/2025/AuthorGuidelines",
      "Excludes references",
      "不含参考文献。", {"aliases":"CV 视觉"}],
    ["isca", "ISCA 2025", 11,
      "https://www.iscaconf.org/isca2025/submit/guidelines.php",
      "Excludes references. List all reference authors.",
      "不含参考文献。请列出所有文献作者。", {"aliases":"体系结构","fullAuthors":true}],
    ["micro", "MICRO 2025", 11,
      "https://www.microarch.org/micro58/submit/guidelines.php",
      "Excludes references. List all reference authors.",
      "不含参考文献。请列出所有文献作者。", {"aliases":"体系结构","fullAuthors":true}],
    ["asplos", "ASPLOS 2025", 11,
      "https://www.asplos-conference.org/asplos2025/cfp/",
      "Count appendices. Exclude references.",
      "附录计入正文，参考文献另计。", {"aliases":"系统 体系结构"}],
    ["eurosys", "EuroSys 2025", 12,
      "https://2025.eurosys.org/cfp.html",
      "Includes appendices. Check additional page exceptions.",
      "正文及附录计入页数。请查看额外页面的例外条款。", {"aliases":"系统"}],
  ]);

  // Model uploads of the full manuscript. A text response or a rebuttal PDF
  // by itself never enables a revision. Sources refer to the exact edition.
  const revisions = {
    'One-shot': ['受邀修订', 'Only after an invitation. Check the decision letter for required changes and files.', '收到修订邀请后再用此项。请按决定信核对修改清单和随附文件。'],
    'Revision': ['修改稿', 'Check the review instructions for this round before uploading a replacement PDF.', '请按本轮审稿通知核对更新论文的要求。'],
    'Major revision': ['大修稿', 'Use only after a major revision decision. Address the requested changes.', '收到大修决定后使用。请逐项核对审稿人要求的修改。'],
    'Minor revision': ['小修稿', 'Include a separate note explaining the changes requested by the reviewers.', '请另附说明，逐项解释如何回应审稿意见。'],
    'Discussion': ['讨论期更新', 'Update the paper during discussion and explain changes in your response.', '讨论期可更新论文，请在回复里说明改动。'],
    'ARR resubmission': ['ARR 重投', 'For another ARR review cycle. Include a revision summary and check the prior submission link.', '适用于新一轮 ARR 评审。请核对上轮稿件链接与修改说明。'],
    'Resubmission': ['受邀重投', 'Use after a Resubmit decision. Check the cycle and required change summary.', '收到 Resubmit 决定后使用。请核对轮次及修改说明。']
  };
  const revised = {}, finals = {};
  function revision(ids, label, limit=null, url, note, zhNote) {
    const [zhLabel,en,zh]=revisions[label];
    for(const id of ids.split(' ')){
      if(!venues[id]||revised[id])throw Error('Invalid revision profile '+id);
      revised[id]={label,zhLabel,limit,url:url||venues[id].url,note:note||en,zhNote:zhNote||zh};
    }
  }
  function final(ids,limit,options={}) {
    for(const id of ids.split(' ')){
      if(!venues[id]||finals[id])throw Error('Invalid final profile '+id);
      finals[id]={limit,...options};
    }
  }
  revision('eurosys eurosys26 eurosys27 nsdi fast fast-short','One-shot');
  revision('sigcomm','One-shot',null,'https://conferences.sigcomm.org/sigcomm/2026/cfp/');
  revision('isca26','Revision',null,'https://www.iscaconf.org/isca2026/submit/callforpapers.php',
    'Research track only. The industry track allows a response without a revised paper.',
    '适用于研究方向。产业方向仅开放答辩，不接收修改稿。');
  revision('isca','Revision',null,'https://www.iscaconf.org/isca2025/submit/papers.php');
  revision('micro26','Revision',null,'https://www.microarch.org/micro59/submit/papers.php');
  revision('micro','Revision',null,'https://www.microarch.org/micro58/submit/papers.php');
  revision('hpca','Revision',null,'https://2026.hpca-conf.org/track/hpca-2026-main-conference');
  revision('asplos asplos26','Major revision',13);
  revision('iclr26','Discussion',10);
  revision('iclr','Discussion',10,'https://iclr.cc/Conferences/2025/CallForPapers');
  revision('acl emnlp','ARR resubmission',8,'https://aclrollingreview.org/cfp');
  revision('acl-short emnlp-short','ARR resubmission',4,'https://aclrollingreview.org/cfp');
  revision('kdd','Resubmission',8,null,
    'After a Resubmit decision, put the change summary on page 1. The body count starts on page 2.',
    '仅限收到 Resubmit 决定的论文。第 1 页放修改说明，正文从第 2 页计数。');
  revised.kdd.frontPages=1;
  revision('sigmod','Revision',13,null,'Check the marked changes and the separate revision letter (up to four pages).','核对修改标记，并另附最多 4 页的修改说明。');
  revision('icse','Revision',11,null,'Include the marked copy. The extra body page is for changes requested by reviewers.','请备好标记修改的版本。新增的 1 页正文用于回应评审要求。');
  revision('ccs','Minor revision');
  revision('ndss','Revision',null,null,'Follow the decision letter for minor or major revisions and the applicable deadline.','请按决定信核对大修或小修的要求和截止时间。');

  final('osdi',14,{url:'https://www.usenix.org/conference/osdi26/instructions-presenters'});
  final('nsdi',12);
  const fastGuide='https://www.usenix.org/conference/fast26/instructions-presenters';
  final('fast',13,{url:fastGuide});
  final('fast-short',7,{url:fastGuide});
  final('ndss',null,{total:18,url:'https://www.ndss-symposium.org/ndss2026/submissions/templates/',
    note:'The PDF limit includes references and appendices.',zhNote:'整份 PDF 上限包括参考文献和附录。'});
  final('sigcomm',12,{url:'https://conferences.sigcomm.org/sigcomm/2026/cameraready/',fullAuthors:true});
  final('isca26',13,{url:'https://www.iscaconf.org/isca2026/submit/cameraready.php'});
  final('hpca',12,{url:'https://2026.hpca-conf.org/track/hpca-2026-camera-ready-instructions'});
  final('asplos26 asplos',13);
  const paid={note:'Standard body limit. If you purchased extra pages, set the approved limit manually.',
    zhNote:'此处显示标准正文上限。如已购买额外页数，请按获准页数手动设置。'};
  final('isca',12,{...paid,url:'https://www.iscaconf.org/isca2025/submit/cameraready.php'});
  final('micro',12,{...paid,url:'https://www.microarch.org/micro58/submit/cameraready.php'});
  final('dac',6,{total:7,note:'Include author details and acknowledgements in the body. One additional page is for references.',zhNote:'作者和致谢计入正文。另有 1 页仅供参考文献使用。'});
  final('neurips',10,{url:'https://neurips.cc/Conferences/2026/MainTrackHandbook'});
  final('iclr26',10);
  final('iclr',10,{url:'https://iclr.cc/Conferences/2025/CallForPapers'});
  final('icml icml26 aistats corl',9);
  final('uai',9,{url:'https://auai.org/uai2026/camera-ready_instructions'});
  final('eccv',15,{url:'https://eccv.ecva.net/',note:'Cited references are extra. Check the placement of acknowledgements on page 15.',zhNote:'引用文献另计，请核对第 15 页的致谢位置。'});
  final('acl emnlp',9);
  final('acl-short emnlp-short',5);
  final('kdd',9,{total:12,note:'Allow at most three pages for references and the appendix combined.',zhNote:'参考文献和附录合计最多 3 页。'});
  final('sigmod',13,{note:'Exclude references. Omit the review appendix from the final paper.',zhNote:'参考文献另计。终稿请移除审稿用附录。'});
  final('icse',11);
  final('usenixsec',null,{total:20,url:'https://www.usenix.org/conference/usenixsecurity26/instructions-presenters-and-authors',
    note:'The total PDF limit includes all appendices and references.',zhNote:'总页数包括所有附录和参考文献。'});

  for (const v of Object.values(venues)) {
    const {id,blind,limit,total=null,url,note,zhNote,paper,fullAuthors,extra}=v;
    const initial={label:'Initial submission',zhLabel:'初次投稿',blind,limit,total,url,note,zhNote,paper,fullAuthors,extra};
    const stages={initial};
    if(revised[id])stages.revision={blind,total:null,...revised[id]};
    stages.final={label:'Camera-ready',zhLabel:'终稿',blind:false,limit:null,total:null,url,
      note:'Confirm the author list, affiliations and acknowledgements in the final PDF.',
      zhNote:'请核对终稿 PDF 中的作者顺序、单位与致谢。',...finals[id]};
    v.stages=stages;
  }


  // Shared by the portable page and the editor. Keep catalogue metadata
  // outside the matching logic so profiles can be added without UI changes.
  if (typeof module !== 'undefined') module.exports = venues;
  else root.VENUES = venues;
})(globalThis);
