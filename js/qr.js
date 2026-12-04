/* QR Model 2, версии 1–5, уровень коррекции L, байтовый режим.
   Реализация алгоритма: битовый поток → Reed–Solomon в GF(256) → матрица → 8 масок.
   Нормализованный HTTPS URL содержит ASCII (Unicode в пути превращается в percent-encoding).
   Предел — 106 байт. Неподдерживаемая длина отклоняется, а не обрезается. */
window.CSQR = (() => {
  const specs = [[19,7],[34,10],[55,15],[80,20],[108,26]];
  function multiply(a,b) { let out=0; for(let i=0;i<8;i++){if(b&1)out^=a;b>>>=1;a<<=1;if(a&256)a^=0x11d;}return out; }
  function correction(data, count) {
    let poly=[1]; let root=1;
    for(let i=0;i<count;i++){const next=Array(poly.length+1).fill(0);poly.forEach((c,j)=>{next[j]^=c;next[j+1]^=multiply(c,root);});poly=next;root=multiply(root,2);}
    const work=data.concat(Array(count).fill(0));
    for(let i=0;i<data.length;i++){const factor=work[i];for(let j=0;j<poly.length;j++)work[i+j]^=multiply(poly[j],factor);}
    return work.slice(-count);
  }
  const masks=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(y/2)+Math.floor(x/3))%2===0,(x,y)=>(x*y)%2+(x*y)%3===0,(x,y)=>((x*y)%2+(x*y)%3)%2===0,(x,y)=>((x+y)%2+(x*y)%3)%2===0];
  function penalty(m) {
    const n=m.length; let score=0,dark=0;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){if(m[y][x])dark++;if(x&&y&&m[y][x]===m[y-1][x]&&m[y][x]===m[y][x-1]&&m[y][x]===m[y-1][x-1])score+=3;}
    for(let axis=0;axis<2;axis++)for(let a=0;a<n;a++){
      let run=0,last=null,line='';
      for(let b=0;b<n;b++){const v=axis?m[b][a]:m[a][b];line+=v?'1':'0';if(v===last)run++;else{if(run>=5)score+=run-2;last=v;run=1;}}
      if(run>=5)score+=run-2;
      for(let i=0;i<=n-11;i++)if(['00001011101','10111010000'].includes(line.slice(i,i+11)))score+=40;
    }
    return score+Math.floor(Math.abs(dark*100/(n*n)-50)/5)*10;
  }
  function encode(text) {
    const bytes=Array.from(new TextEncoder().encode(text));
    if(bytes.some(b=>b>127))throw Error('Перед генерацией нормализуйте URL.');
    const vi=specs.findIndex(s=>bytes.length*8+12<=s[0]*8);
    if(vi<0)throw Error('Адрес слишком длинный: поддерживается до 106 байт. Используйте короткий публичный адрес без параметров.');
    const version=vi+1,[capacity,ecc]=specs[vi],bits=[];
    const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1);};
    put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));put(0,Math.min(4,capacity*8-bits.length));while(bits.length%8)bits.push(0);
    const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
    for(let i=0;data.length<capacity;i++)data.push(i%2?0x11:0xec);
    const words=data.concat(correction(data,ecc)); const stream=words.flatMap(v=>Array.from({length:8},(_,i)=>(v>>>(7-i))&1));
    const n=17+4*version,base=Array.from({length:n},()=>Array(n).fill(false)),fixed=Array.from({length:n},()=>Array(n).fill(false));
    const set=(x,y,v)=>{if(x>=0&&y>=0&&x<n&&y<n){base[y][x]=!!v;fixed[y][x]=true;}};
    function finder(cx,cy){for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);}}
    finder(3,3);finder(n-4,3);finder(3,n-4);
    for(let i=8;i<n-8;i++){set(i,6,i%2===0);set(6,i,i%2===0);}
    if(version>1){const c=n-7;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(c+dx,c+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
    function format(matrix,mask,reserve=false){
      const value=(1<<3)|mask;let rem=value;for(let i=0;i<10;i++)rem=(rem<<1)^((rem>>>9)*0x537);const code=((value<<10)|rem)^0x5412;
      const write=(x,y,i)=>{matrix[y][x]=!!((code>>>i)&1);if(reserve)fixed[y][x]=true;};
      for(let i=0;i<=5;i++)write(8,i,i);write(8,7,6);write(8,8,7);write(7,8,8);for(let i=9;i<15;i++)write(14-i,8,i);
      for(let i=0;i<8;i++)write(n-1-i,8,i);for(let i=8;i<15;i++)write(8,n-15+i,i);matrix[n-8][8]=true;if(reserve)fixed[n-8][8]=true;
    }
    format(base,0,true);
    let best=null,min=Infinity;
    for(let mask=0;mask<8;mask++){
      const matrix=base.map(r=>r.slice());let bit=0,up=true;
      for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let step=0;step<n;step++){const y=up?n-1-step:step;for(let j=0;j<2;j++){const x=right-j;if(!fixed[y][x])matrix[y][x]=!!(stream[bit++]||0)!==masks[mask](x,y);}}up=!up;}
      format(matrix,mask);const cost=penalty(matrix);if(cost<min){min=cost;best=matrix;}
    }
    return best;
  }
  function svg(matrix) {
    const n=matrix.length+8; let path=''; matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)path+='M'+(x+4)+','+(y+4)+'h1v1h-1z';}));
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 '+n+' '+n+'" role="img" aria-label="QR-код публичного адреса CodeStart" shape-rendering="crispEdges"><rect width="'+n+'" height="'+n+'" fill="white"/><path d="'+path+'" fill="black"/></svg>';
  }
  function canvas(matrix) {
    const n=matrix.length+8,scale=Math.ceil(1024/n),c=document.createElement('canvas');c.width=c.height=n*scale;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#000';matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);}));return c;
  }
  return {encode,svg,canvas};
})();
