/* Только инструмент разработки; сервер не требуется для работы CodeStart. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const out=path.join(root,'tests/results');fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
  if(req.url==='/__qr_check'&&req.method==='POST'){
    const chunks=[];req.on('data',c=>chunks.push(c));req.on('end',()=>{try{
      const decoder=require(path.join(require('node:os').tmpdir(),'codestart-jsqr-test.js'));
      const pixels=new Uint8ClampedArray(Buffer.concat(chunks)),width=Number(req.headers['x-width']);
      const decoded=decoder(pixels,width,width);res.setHeader('Content-Type','application/json');res.end(JSON.stringify({data:decoded?.data||null,width}));
    }catch(e){res.writeHead(500);res.end(JSON.stringify({error:e.message}));}});return;
  }
  if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return;}
  if(req.url==='/__test_results'&&req.method==='POST'){let body='';req.on('data',c=>body+=c);req.on('end',()=>{fs.writeFileSync(path.join(out,'browser.json'),body);res.end('ok');console.log(body);const result=JSON.parse(body);if(!result.done||result.reports.some(r=>!r.pass))process.exitCode=1;setTimeout(()=>{child.kill();server.close();},500);});return;}
  const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/codestart\//,'/');const file=path.resolve(root,'.'+rel);if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}try{res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');let data=fs.readFileSync(file);if(path.extname(file)==='.html')data=data.toString().replace('<head>','<head><script>window.__errors=[];addEventListener("error",e=>window.__errors.push(e.message));addEventListener("unhandledrejection",e=>window.__errors.push(String(e.reason)));</script>');res.end(data);}catch{res.writeHead(404);res.end('Not found');}
});
let child;server.listen(8765,'127.0.0.1',()=>{
  const url='http://127.0.0.1:8765/codestart/tests/harness.html';
  child=cp.spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu','--in-process-gpu','--disable-software-rasterizer','--disable-background-timer-throttling','--disable-renderer-backgrounding','--no-first-run','--no-default-browser-check','--disable-background-networking','--user-data-dir='+path.join(out,'browser-profile-2'),url],{windowsHide:true,stdio:'ignore'});
  console.log('Running headless Chrome integration checks at '+url);
});
setTimeout(()=>{console.error('Browser test timeout');child?.kill();server.close();process.exitCode=1;},90000).unref();
