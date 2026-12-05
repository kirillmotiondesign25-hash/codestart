const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({});ctx.window=ctx;
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
let checks=0;
function expect(v,label){checks++;assert(v,label);}
const pages=['index','courses','lesson','playground','profile','about','share','sandbox'];
for(const page of pages){
  const source=read(page+'.html');expect(source.includes('lang="ru"'),page+' language');
  for(const [,asset] of source.matchAll(/(?:src|href)="((?!https?:|#)[^"]+)"/g)){
    expect(fs.existsSync(path.join(root,asset.split("?")[0])),page+' '+asset);
  }
  expect(!/Идея, которая стала проектом|От первой строки до своего проекта|Всё получится/i.test(source),'outdated phrase');
}
vm.runInContext(read('js/courses.js'),ctx);
for(const file of ['html','css','javascript','html-lists','css-grid','js-functions']) vm.runInContext(read('js/curriculum/'+file+'.js'),ctx);
vm.runInContext(read('js/config.js'),ctx);
const {courses,lookup}=ctx.CSCurriculum;
const counts={courses:courses.length,modules:0,capstones:0,steps:lookup.size,workshops:0,practice:0,criteria:0,questions:0};
for(const course of courses){
  expect(course.modules.filter(m=>m.blocks.length===5).length>=3,course.id+' full modules');
  for(const mod of course.modules){
    expect(mod.source.startsWith('https://developer.mozilla.org/'),'MDN link');
    if(mod.blocks[0].type==='project')counts.capstones++;else counts.modules++;
    for(const block of mod.blocks){
      if(block.type==='workshop'){counts.workshops++;expect(block.steps.length>=3,'phased workshop');}
      if(block.type==='practice')counts.practice++;
      for(const s of block.steps){
        expect(s.title&&s.goal&&s.id.startsWith(course.id+'-'+mod.id),'step metadata');
        if(['practice','workshop','project'].includes(block.type))expect(s.task&&s.checks.length,'exercise criteria');
        for(const c of s.checks||[]){counts.criteria++;expect(c.label&&['html','css','tracks','width','function','event'].includes(c.kind),'criterion shape');}
        for(const q of s.questions||[]){counts.questions++;expect(q.why&&q.correct.length&&q.correct.every(i=>i>=0&&i<q.choices.length),'question explanation');}
      }
    }
  }
}
expect(new Set(lookup.keys()).size===counts.steps,'unique ids');
expect(ctx.CodeStartConfig.PUBLIC_SITE_URL==='https://kirillmotiondesign25-hash.github.io/codestart/','public URL');
expect(!/\beval\s*\(|\bnew Function\s*\(/.test(read('js/app.js')+read('js/frame-runtime.js')),'no evaluation in app');
expect(read('sandbox.html').includes("connect-src 'none'"),'no sandbox connection');
console.log(JSON.stringify({checks,...counts},null,2));
