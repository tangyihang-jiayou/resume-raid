// A fully offline copy. Data URLs also keep the exported canvas origin-clean on file://.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(file,'utf8');
const url = file => {
  const mime = {'.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'}[path.extname(file)];
  return 'data:'+mime+';base64,'+fs.readFileSync(file).toString('base64');
};
const pics = Object.fromEntries(fs.readdirSync('assets').filter(n=>n.endsWith('.webp')).map(name=>[name.slice(0,-5),url('assets/'+name)]));
const css=read('src/style.css').replaceAll(/\.\.\/(assets\/[\w.]*woff2)/g,(_,file)=>url(file));
const license=['NotoSansSC','LilitaOne'].map(name=>read('assets/OFL-'+name+'.txt')).join('\n');
let page=read('index.html')
  .replace('<link rel="stylesheet" href="src/style.css">',()=>'<style>'+css+'</style>')
  .replace('<link rel="preload" href="assets/logo.webp" as="image">','')
  .replace('href="assets/icon.png"','href="'+url('assets/icon.png')+'"')
  .replace(/(srcset|src)="assets\/(\w+)\.webp"/g,'data-$1="$2"')
  .replace(/<script src="(src\/[\w.]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>')
  .replace('</main>',()=>`</main>
    <script>
      window.embedded=${JSON.stringify(pics)};
      for (const el of document.querySelectorAll('[data-srcset]')) el.srcset=embedded[el.dataset.srcset];
      for (const el of document.querySelectorAll('[data-src]')) el.src=embedded[el.dataset.src];
    </script>
    <!--${license}-->`);
const dest=process.argv[2]||'lab/resume-raid.html';
fs.mkdirSync(path.dirname(dest),{recursive:true});
fs.writeFileSync(dest,page);
console.log(dest,fs.statSync(dest).size);
