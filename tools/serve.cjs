const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.md':'text/plain; charset=utf-8'};
function serve(){
  return http.createServer((req,res)=>{
    let rel;try{rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return;}
    const prefix='/codestart/';
    if(!rel.startsWith(prefix)){res.writeHead(404).end();return;}
    const parts=(rel.slice(prefix.length)||'index.html').split('/');
    if(parts.some(s=>!s||s.startsWith('.')||/[^\w.-]/.test(s))||['tests','tools'].includes(parts[0])){res.writeHead(404).end();return;}
    const file=path.resolve(root,...parts);
    if(!file.startsWith(root+path.sep)||!types[path.extname(file)]){res.writeHead(404).end();return;}
    fs.readFile(file,(err,data)=>{
      if(err){res.writeHead(404).end();return;}
      res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'}).end(data);
    });
  });
}
if(require.main===module)serve().listen(8765,'127.0.0.1',()=>console.log('http://127.0.0.1:8765/codestart/'));
module.exports=serve;
