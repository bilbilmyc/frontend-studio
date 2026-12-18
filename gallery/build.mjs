import { build } from "esbuild";
import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
const root = 'skills/frontend-studio/assets/';
const names = ['apple','linear','notion','vercel','material','professional'];
const palettes = await Promise.all(names.map(name=>readFile(root+'presets/'+name+'/tokens.css','utf8')));
const css=await Promise.all([root+'base.css',root+'layouts.css',root+'components.css','gallery/app.css','gallery/guide.css'].map(p=>readFile(p,'utf8')));
const files=['studio-sheet.png','dolomites.png','pine-house.png'];
const images=await Promise.all(files.map(p=>readFile('gallery/images/'+p,'base64')));
const result=await build({entryPoints:['gallery/app.jsx'],tsconfigRaw:{compilerOptions:{alwaysStrict:true}},bundle:true,write:false,format:'iife',minify:true,charset:'utf8',target:'es2022',jsx:'automatic',legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'}});
const icon=await readFile(root+'studio.svg','base64');
const notice=await readFile('THIRD_PARTY_NOTICES.md','utf8');
const license=await readFile('LICENSE','utf8');
const markup=sources=>[
  '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
  '<link rel="icon" href="data:image/svg+xml;base64,'+icon+'">',
  '<title>Frontend Studio · 产品形态与视觉风格</title><style id="preset"></style><style>',...css,'</style></head><body><div id="root"></div>',
  '<script id="styles" type="application/json">'+JSON.stringify(palettes)+'</script>',
  '<script id="images" type="application/json">'+JSON.stringify(sources)+'</script>',
  '<script>',result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'),'</script>',
  '<!--\n'+(license+'\n'+notice).replaceAll('--','—')+'\n--></body></html>'
].join('\n');
await mkdir('dist/site/images',{recursive:true});
await Promise.all(files.map(p=>copyFile('gallery/images/'+p,'dist/site/images/'+p)));
await writeFile('dist/studio.html',markup(images));
await writeFile('dist/site/index.html',markup(files.map(p=>'./images/'+p)));
console.log('Built dist/studio.html and dist/site');
