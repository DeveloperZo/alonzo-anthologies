// print selected line ranges of the 3dbbab5 copy (read-only)
const fs=require('fs');const S='F:\\Programming\\_c3lab10\\anthologies\\harness-engineering-series\\studio\\';
const show=(f,a,b)=>{const L=fs.readFileSync(S+f,'utf8').split(/\r?\n/);console.log('=== '+f+' '+a+'-'+b);for(let i=a;i<=b&&i<=L.length;i++)console.log(i+': '+L[i-1].slice(0,330));};
const args=process.argv.slice(2);for(let i=0;i<args.length;i+=3)show(args[i],+args[i+1],+args[i+2]);
