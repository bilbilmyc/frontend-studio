import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {defaultManager,inspectProject} from '../skills/frontend-studio/scripts/inspect_project.mjs';
import {changes} from './version.mjs';
const pending=changes('.','sync').edited;
assert.equal(pending.size,0,'Run npm run bump -- sync and commit: '+[...pending.keys()].join(', '));
const pkg=JSON.parse(fs.readFileSync('package.json'));
const launcher=JSON.parse(fs.readFileSync('launcher/package.json'));
assert.ok(pkg.private);
assert.equal(launcher.name,pkg.name);
assert.equal(launcher.version,pkg.version);
assert.equal(launcher.bin['frontend-studio'],'launch.mjs');
assert.equal(fs.readFileSync('launcher/LICENSE','utf8'),fs.readFileSync('LICENSE','utf8'));
const root='skills/frontend-studio';
const get=p=>fs.readFileSync(path.join(root,p),'utf8');
assert.equal(pkg.version,get('VERSION').trim());
assert.equal(pkg.version,JSON.parse(fs.readFileSync('package-lock.json')).version);
assert.ok(get('SKILL.md').includes('version: "'+pkg.version+'"'));
assert.equal(get('LICENSE'),fs.readFileSync('LICENSE','utf8'));
assert.equal(pkg.license,'MIT');
const catalog=JSON.parse(get('assets/catalog.json'));
for(const [k,n] of Object.entries({styles:16,densities:6,effects:11}))assert.equal(new Set(catalog[k].map(r=>r[0])).size,n);
assert.deepEqual(fs.readdirSync(root+'/assets/presets').sort(),catalog.styles.map(r=>r[0]).sort());
for(const [name] of catalog.styles){
  assert.ok(get('assets/presets/'+name+'/tokens.css').startsWith('/* frontend-studio v'+pkg.version+' | '+name));
}
const config=get('agents/openai.yaml');
for(const [,file] of config.matchAll(/icon_(?:small|large): "(.+?)"/g))assert.ok(get(file).length);
assert.ok(config.includes('allow_implicit_invocation: true'));
assert.equal(JSON.parse(get('assets/templates/preferences.example.json')).packageManager,defaultManager);
assert.equal(inspectProject('.').manager,'npm');
assert.equal(JSON.parse(fs.readFileSync('package-lock.json')).packages[''].version,pkg.version);
for(const f of ['README.md','README.en.md',root+'/SKILL.md']){
  const source=fs.readFileSync(f,'utf8');
  assert.ok(source.includes('releases/download/v'+pkg.version+'/studio.html'),f);
  if(f.startsWith('README')){
    assert.ok(source.includes('v'+pkg.version+'/frontend-studio-'+pkg.version+'.tgz'),f);
    for(const cmd of ['install','update'])assert.ok(source.includes('npx frontend-studio '+cmd),f);
  }
}
assert.equal(fs.readdirSync('skills').length,1);
const screenshotCount=fs.readdirSync(root,{recursive:true}).filter(n=>n.endsWith('.jpg')).length;
assert.equal(screenshotCount,60);
const patterns=JSON.parse(get('assets/patterns.json'));
assert.equal(new Set(patterns.map(r=>r[0])).size,44);
for(const [id] of patterns)assert.ok(get('references/patterns.md').includes('?scene=page-'+id+')'),id);
for(const [id] of catalog.styles){
  for(const size of ['desktop','mobile'])assert.ok(get('references/styles.md').includes('/'+id+'-'+size+'.jpg'),id);
}
assert.equal(fs.readdirSync(root+'/assets/examples').filter(f=>f.endsWith('.jpg')).length,20);
for(const p of fs.readdirSync(root,{recursive:true})){
  assert.ok(!p.endsWith('.html')&&!p.endsWith('.pyc')&&!p.endsWith('preferences.json'),p);
  if(!p.endsWith('.md'))continue;
  for(const [,link] of get(p).matchAll(/\]\(([^)]+)\)/g)){
    if(link.startsWith('https://'))continue;
    const dest=path.resolve(root,path.dirname(p),link);
    assert.ok(dest.startsWith(path.resolve(root)+path.sep)&&fs.statSync(dest).isFile(),p+' -> '+link);
  }
}
console.log(pkg.name,pkg.version,'metadata, license, icons, defaults, presets, links and',screenshotCount,'screenshots OK');
