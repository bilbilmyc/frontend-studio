import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const skill='skills/frontend-studio';
const core=/^(0|[1-9]\d{0,9})\.(0|[1-9]\d{0,9})\.(0|[1-9]\d{0,9})$/;

export function parts(value){
  assert.equal(typeof value,'string');
  assert.match(value,core,'Expected a stable x.y.z version, got '+value);
  return value.split('.').map(Number);
}

export function compare(left,right){
  const a=parts(left),b=parts(right);
  return a[0]-b[0] || a[1]-b[1] || a[2]-b[2];
}

export function increase(current,target){
  const nums=parts(current);
  const index=['major','minor','patch'].indexOf(target);
  if(index>=0){
    nums[index]++;
    nums.fill(0,index+1);
    target=nums.join('.');
  }
  assert.ok(compare(target,current)>0,'Version must be greater than '+current);
  return target;
}

// Resolve all replacements before writing. Never re-number historic changelog entries or test data.
export function changes(dir,target){
  const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
  const current=JSON.parse(read('package.json')).version;
  const version=target==='sync'?current:increase(current,target);
  parts(version);
  const edited=new Map();
  const update=(file,fn)=>{
    const before=read(file);
    const after=fn(before);
    if(before!==after)edited.set(file,after);
  };
  const replace=(text,pattern,fn,count=1)=>{
    let found=0;
    const result=text.replace(pattern,(...args)=>{found++;return fn(...args)});
    assert.equal(found,count,'Missing or ambiguous version field '+pattern);
    return result;
  };
  for(const file of ['package.json','launcher/package.json','package-lock.json']){
    update(file,text=>{
      const manifest=JSON.parse(text);
      assert.equal(manifest.name,'frontend-studio');
      manifest.version=version;
      if(file==='package-lock.json')manifest.packages[''].version=version;
      // Preserve formatting and all dependency versions.
      let result=replace(text,/^(  "version":\s*")[^"]+(")/m,(_,a,b)=>a+version+b);
      if(file==='package-lock.json'){
        result=replace(result,/("packages":\s*\{\s*"":\s*\{[^{}]*?"version":\s*")[^"]+(")/,(_,a,b)=>a+version+b);
      }
      assert.deepEqual(JSON.parse(result),manifest);
      return result;
    });
  }
  update(skill+'/VERSION',()=>version+'\n');
  for(const file of ['README.md','README.en.md',skill+'/SKILL.md']){
    update(file,text=>{
      let result=replace(text,/releases\/download\/v[\d.]+\/studio\.html/g,()=>`releases/download/v${version}/studio.html`);
      if(file.endsWith('/SKILL.md')){
        return replace(result,/^  version: "[\d.]+"$/gm,()=>`  version: "${version}"`);
      }
      result=replace(result,/releases\/download\/v[\d.]+\/frontend-studio-[\d.]+\.tgz/g,
        ()=>`releases/download/v${version}/frontend-studio-${version}.tgz`);
      return replace(result,/(<summary>(?:需要固定到 |Pin the installer to version ))[\d.]+/g,(_,p)=>p+version);
    });
  }
  for(const [name] of JSON.parse(read(skill+'/assets/catalog.json')).styles){
    assert.match(name,/^[a-z-]+$/);
    update(`${skill}/assets/presets/${name}/tokens.css`,text=>
      replace(text,/^\/\* frontend-studio v[\d.]+ \| /,()=>`/* frontend-studio v${version} | `));
  }
  return {version,edited};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [target,...args]=process.argv.slice(2);
  assert.ok(target&&args.length===0,'Use npm run bump -- patch, minor, major or x.y.z');
  const {version,edited}=changes('.',target);
  for(const [file,data] of edited)fs.writeFileSync(file,data);
  console.log(`Frontend Studio ${version} · synchronized ${edited.size} files. Review and commit the changes together.`);
}
