/* Снимки локальных страниц без сторонних зависимостей. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'tests/results');fs.mkdirSync(out,{recursive:true});
for(const [page,width] of [['index',375],['index',768],['index',1024],['index',1440],['lesson',375],['playground',1440],['share',375]]){
  const wrapper=path.join(out,'visual-'+page+'-'+width+'.html');
  fs.writeFileSync(wrapper,`<!doctype html><html><body style="margin:0"><iframe title="Visual check" src="../../${page}.html" style="display:block;border:0;width:${width}px;height:1100px"></iframe></body></html>`);
  const result=cp.spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-sandbox','--disable-gpu','--in-process-gpu','--disable-software-rasterizer','--hide-scrollbars','--no-first-run','--user-data-dir='+path.join(out,'visual-profile'),`--screenshot=${path.join(out,page+'-'+width+'.png')}`,`--window-size=${width},1100`,'--virtual-time-budget=1200','file:///'+wrapper.replaceAll('\\','/')],{timeout:20000,windowsHide:true,encoding:'utf8'});
  console.log(page,width,result.status===0?'saved':'FAILED '+result.stderr?.slice(-200));
}
