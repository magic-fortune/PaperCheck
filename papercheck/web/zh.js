'use strict';
const PC_ZH={
 'layout.summary':'本轮按首页为修改说明估算正文页数。请确认第 1 页是规定的单页说明。',
 'final.placeholder':'终稿可能仍有匿名占位文字，请恢复作者与单位并检查首页的实际署名。',
 'final.template':'源码可能仍启用了匿名或审稿模式，请按会议终稿模板重新编译并核对署名。',
 'anon.email':'正文或源文件含邮箱地址。请核对匿名稿中是否可见。',
 'anon.tex':'源码含身份字段。匿名模板可能隐藏该字段，请另行查看编译结果。',
 'anon.name':'发现与填写的姓名或单位一致的文字。',
 'anon.metadata':'PDF 文档属性或 XMP 中存在作者信息，请核对匿名导出设置。',
 'anon.metadataHint':'PDF 属性中存在可能识别身份的文字。',
 'anon.link':'链接可能泄露代码仓库所有者或作者身份。',
 'anon.institution':'发现机构或实验室名称，请结合上下文判断。',
 'anon.annotation':'PDF 批注含署名，请检查批注属性。',
 'anon.selfcite':'第一人称提及既往工作，请按投稿要求核对自引措辞。',
 'anon.funding':'发现致谢、资助机构或项目编号线索。',
 'anon.pdfauthor':'源码显式指定了 PDF 作者。',
 'layout.font':'部分字体小于设置的阈值，请检查图注、坐标轴和上下标。',
 'layout.margin':'文字靠近页面边缘，请检查溢出、页眉或裁切。',
 'layout.glyph':'发现方框或未映射字符，请查看原稿确认是否为缺字。',
 'layout.total':'请核对总页数上限及参考文献额外页数。',
 'layout.limit':'估算的正文页数超过上限，请人工确认参考文献和附录的边界。',
 'layout.page':'页面宽度发生变化，请检查页面尺寸和旋转。',
 'layout.letter':'页面尺寸与 US Letter 不一致。',
 'latex.build':'编译日志含需要关注的诊断信息。',
 'latex.environment':'请检查 LaTeX 环境是否成对闭合。',
 'ref.missing':'在所选文献库中找不到引用键，请确认是否已加入全部文献库。',
 'ref.missingNumber':'未提取到对应编号的参考文献，请查看原始 PDF。',
 'ref.duplicate':'同一个键被定义多次。',
 'ref.sameWork':'标题或 DOI 可能重复。',
 'ref.format':'未识别出文献标题。',
 'ref.unused':'当前选中的源码未使用此文献。',
 'ref.uncited':'未找到对这一图、表或公式标签的引用。',
 'ref.style':'请核对该会议是否要求列出全部作者。',
 'ref.target':'未找到交叉引用的目标，请加入所有子文件。',
 'ref.unresolved':'可能存在未解析的引用标记。',
 'ref.unmentioned':'找到图表标题，未识别到对应的正文引用。',
 'ref.numberDuplicate':'发现重复的文献编号。',
 'data.schema':'请使用 metric,value 作为 CSV 表头。',
 'data.number':'该行数值无效。',
 'data.conflict':'同名指标的数字不同，请检查划分、单位和四舍五入。',
 'figure.dpi':'按当前栏宽换算，图片分辨率低于设定值。',
 'figure.contrast':'两种主要填充色在灰度下接近，建议增加纹理或不同点形。',
 'pdf.noText':'无法提取文字。扫描件或转曲字体需要人工查看。',
 'text.acronym':'多次使用该缩写，但未识别到括号内的首次定义。'
};
function localNote(s){
 if(s.startsWith('No page cap'))return '此阶段未预设页数。请核对会议通知，或手动设置正文上限。';
 if(s.startsWith('Browser PDF'))return '浏览器版不检查字体嵌入及 PDF 内嵌图片的 DPI。这两项请用命令行检查。';
 if(s.startsWith('Source-only'))return '仅检查了源文件。请加入 PDF 核对版面及实际可见的署名。';
 if(s.startsWith('Include the .bib'))return '请加入 .bib 文件以检查文献键。';
 if(s.startsWith('Findings capped'))return '报告上限为 1200 条，请分批检查。';
 return s;
}
const PC_TITLES={
 'layout.summary':'核对首页修改说明',
 'final.placeholder':'终稿仍有匿名占位文字','final.template':'终稿仍有审稿模板选项',
 'anon.email':'发现邮箱地址','anon.tex':'源文件含作者信息','anon.name':'匹配到姓名或单位','anon.metadata':'PDF 属性中留有作者姓名',
 'anon.metadataHint':'文档属性可能泄露身份','anon.link':'链接可能指向个人账号','anon.institution':'提及了所属机构','anon.annotation':'PDF 批注含署名',
 'anon.selfcite':'第一人称自引','anon.funding':'包含致谢或资助信息','anon.pdfauthor':'源码设置了 PDF 作者',
 'layout.font':'部分文字字号过小','layout.margin':'文字靠近页面边缘','layout.glyph':'可能存在缺字','layout.total':'PDF 总页数超限','layout.limit':'正文可能超页','layout.page':'页面宽度不一致',
 'layout.letter':'页面尺寸与要求不符','latex.build':'编译日志有警告','latex.environment':'LaTeX 环境可能未闭合',
 'ref.missing':'找不到引用的文献','ref.missingNumber':'文献编号无法对应','ref.duplicate':'重复定义','ref.sameWork':'疑似重复文献','ref.format':'文献可能缺少标题',
 'ref.unused':'未引用的文献','ref.uncited':'未引用的图表或公式','ref.style':'作者名单可能不完整','ref.target':'找不到引用的标签',
 'ref.unresolved':'未解析的引用','ref.unmentioned':'图表可能未在正文提及','ref.numberDuplicate':'文献编号重复',
 'data.schema':'CSV 表头格式不符','data.number':'数据格式错误','data.conflict':'数值不一致',
 'figure.dpi':'单栏图片分辨率偏低','figure.contrast':'灰度打印时颜色相近','pdf.noText':'页面没有可提取文字','text.acronym':'缩写可能未定义'
};
