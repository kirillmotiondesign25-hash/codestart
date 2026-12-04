const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),context={window:{},TextEncoder};let checks=0;
for(const file of fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js'))){new vm.Script(fs.readFileSync(path.join(root,'js',file),'utf8'),{filename:file});checks++;}
for(const file of ['config','courses','qr','playground'])vm.runInNewContext(fs.readFileSync(path.join(root,'js',file+'.js'),'utf8'),context);
const courses=context.window.CSCourses;assert.deepEqual(Array.from(courses,c=>c.lessons.length),[8,9,11]);
const ids=new Set();for(const c of courses)for(const lesson of c.lessons){assert(!ids.has(lesson.id));ids.add(lesson.id);assert(lesson.title.length>1);for(const field of ['goal','code','task','hint'])assert(lesson[field]?.length>10,lesson.id+' '+field);assert(lesson.theory.length>=2);assert(lesson.quiz.options.length===3);assert(lesson.quiz.answer>=0&&lesson.quiz.answer<3);assert(lesson.quiz.explanation.length>20);checks++;}
for(const page of ['index','courses','lesson','playground','profile','about','share']){
  const html=fs.readFileSync(path.join(root,page+'.html'),'utf8');assert(html.includes('lang="ru"'));assert(html.includes('name="viewport"'));
  for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){const value=match[1];if(/^(https?:|data:)/.test(value))continue;const file=value.split(/[?#]/)[0];assert(fs.existsSync(path.join(root,file)),page+' broken path '+file);}
  checks++;
}
const src=context.window.CSPlayground.source(context.window.CSPlayground.example,'test','nonce');new vm.Script(src.slice(src.indexOf('>',src.indexOf('<script'))+1,src.lastIndexOf('</script>')));checks++;
for(const n of [1,17,18,32,33,53,54,78,79,106]){const matrix=context.window.CSQR.encode('x'.repeat(n));assert(matrix.length>=21&&matrix.length<=37);assert(matrix.every(row=>row.length===matrix.length&&row.every(v=>typeof v==='boolean')));checks++;}
assert.throws(()=>context.window.CSQR.encode('x'.repeat(107)));checks++;
const code=fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(root,'js',f),'utf8')).join('\n');
assert(!/\beval\s*\(|new\s+Function\s*\(|\.innerHTML\s*=|document\.write\s*\(/.test(code),'unsafe sink');
assert(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(code),'unexpected network API');checks+=2;
console.log(JSON.stringify({passed:true,checks,lessons:ids.size,pages:7,files:fs.readdirSync(path.join(root,'js')).length},null,2));
