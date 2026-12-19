import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {changes,compare,increase} from '../tools/version.mjs';
import {checkPublished,digest,finalize,integrity,manifest,npmReady,packageName,plan,prepare,releaseFiles,releaseNotes,verifyFiles} from '../tools/release.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const json=file=>JSON.parse(fs.readFileSync(file));
const skill='skills/frontend-studio';
const current=json(path.join(root,'package.json')).version;
const next=increase(current,'patch');
function fixture(t){
  const parent=fs.realpathSync(os.tmpdir());
  const dir=fs.mkdtempSync(path.join(parent,'studio-release-'));
  t.after(()=>{
    assert.equal(path.dirname(fs.realpathSync(dir)),parent);
    assert.ok(path.basename(dir).startsWith('studio-release-'));
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
  });
  const file=name=>path.join(dir,name);
  const write=(name,data)=>{
    fs.mkdirSync(path.dirname(file(name)),{recursive:true});
    fs.writeFileSync(file(name),data);
  };
  return {dir,file,write,read:name=>fs.readFileSync(file(name))};
}

test('only strictly increasing stable versions are accepted',()=>{
  assert.equal(increase('1.2.9','patch'),'1.2.10');
  assert.equal(increase('1.2.9','minor'),'1.3.0');
  assert.equal(increase('1.2.9','major'),'2.0.0');
  assert.equal(increase('1.2.9','1.10.0'),'1.10.0');
  assert.ok(compare('2.10.0','2.9.8')>0);
  for(const bad of ['next','v3.1.2','2.0.0-rc.0','1.0.0','1.2.9','3.01.0','2.0.0+meta','3.0.0\nx']){
    assert.throws(()=>increase('1.2.9',bad));
  }
});

test('one version update synchronizes all derived files and leaves historic entries and dependencies alone',t=>{
  const {dir,file,write,read}=fixture(t);
  const keys=changes(root,'minor').edited;
  const presets=json(path.join(root,skill,'assets/catalog.json')).styles;
  assert.equal(keys.size,7+presets.length);
  for(const key of [...keys.keys(),skill+'/assets/catalog.json','CHANGELOG.md'])write(key,fs.readFileSync(path.join(root,key)));
  assert.equal(changes(dir,'sync').edited.size,0);
  const history=read('CHANGELOG.md');
  const packages=json(file('package-lock.json')).packages;
  for(const [key,data] of changes(dir,'patch').edited)write(key,data);
  assert.equal(changes(dir,'sync').edited.size,0);
  assert.equal(json(file('launcher/package.json')).version,next);
  assert.equal(read(skill+'/VERSION').toString().trim(),next);
  for(const [key] of presets)assert.ok(read(skill+'/assets/presets/'+key+'/tokens.css').toString().startsWith('/* frontend-studio v'+next+' '));
  assert.deepEqual(read('CHANGELOG.md'),history);
  packages[''].version=next;
  assert.deepEqual(json(file('package-lock.json')).packages,packages);
  write(skill+'/VERSION','1.0.0\n');
  assert.deepEqual([...changes(dir,'sync').edited.keys()],[skill+'/VERSION']);
  write('README.md','broken');
  assert.throws(()=>changes(dir,'minor'),/Missing or ambiguous/);
});

function releaseFixture(t){
  const {dir,read,write,file}=fixture(t);
  const html='<script id="styles" type="application/json">'+JSON.stringify(['/* frontend-studio v'+next+' | example */'])+'</script>';
  for(const [key,value] of Object.entries({
    [packageName(next)]:'private installer',['npm/'+packageName(next)]:'public launcher',
    'site/index.html':html,'site/images/photo.png':'example','studio.html':html
  }))write(key,value);
  write('SHA256SUMS.txt',releaseFiles(next).slice(0,2).map(f=>digest(read(f))+'  '+f+'\n').join(''));
  const meta=manifest(dir,next,'a'.repeat(40));
  let latest={tag_name:'v'+current,draft:false,prerelease:false,target_commitish:'b'.repeat(40)};
  let draft=null,tag=null;
  const info={'dist-tags':{latest:current},versions:{[current]:{dist:{integrity:'old'}}}};
  const writes=[];
  const api={
    latest:async()=>latest, npm:async()=>info, tag:async()=>tag,find:async()=>draft,release:async()=>draft,
    create:async fields=>{writes.push('draft');draft={...fields,id:1,assets:[]};return draft},
    upload:async(id,name,data)=>{
      assert.equal(id,1);
      writes.push(name);
      draft.assets.push({name,state:'uploaded',digest:'sha256:'+digest(data)});
    },
    publish:async id=>{
      assert.equal(id,1);
      writes.push('publish');draft.draft=false;latest=draft;tag={object:{sha:meta.sha}};
    }
  };
  const register=()=>{info.versions[next]={dist:{integrity:meta.launcher}}};
  const makeLatest=()=>{register();info['dist-tags'].latest=next};
  return {dir,file,read,write,meta,info,writes,api,register,makeLatest};
}

test('same-name npm and GitHub archives cannot be exchanged, wrong SHA and corrupt files fail',t=>{
  const {dir,write,read,meta}=releaseFixture(t);
  assert.equal(meta.launcher,integrity(Buffer.from('public launcher')));
  verifyFiles(dir,meta,meta.sha);
  assert.throws(()=>verifyFiles(dir,meta,'b'.repeat(40)),/commit/);
  write('npm/'+packageName(next),read(packageName(next)));
  assert.throws(()=>verifyFiles(dir,meta,meta.sha),/launcher/);
  write('studio.html','corrupt');
  assert.throws(()=>verifyFiles(dir,meta,meta.sha),/studio.html/);
});

test('rehearsal, unchanged commit and backwards version cannot create releases',async t=>{
  const {api,info,read,meta,writes}=releaseFixture(t);
  const latest=await api.latest();
  assert.equal(await prepare(meta,api,read,'',true),'probe');
  assert.equal(await prepare({...meta,version:current},api,read,''),'current');
  assert.throws(()=>plan({...meta,version:'0.0.0'},latest,info),/downgrade/);
  assert.throws(()=>plan(meta,latest,{...info,'dist-tags':{latest:increase(next,'patch')}}),/downgrade/);
  assert.deepEqual(writes,[]);
});

test('partial upload resumes missing assets, registry delay prevents promotion, repeat runs are safe',async t=>{
  const {meta,api,writes,info,read,register,makeLatest}=releaseFixture(t);
  const upload=api.upload;
  api.upload=async(id,file,data)=>{if(file==='studio.html')throw Error('disconnect');await upload(id,file,data)};
  await assert.rejects(prepare(meta,api,read,''),/disconnect/);
  assert.deepEqual(writes,['draft',packageName(next)]);
  api.upload=upload;
  assert.equal(await prepare(meta,api,read,''),'release');
  assert.deepEqual(writes,['draft',...releaseFiles(next)]);
  await assert.rejects(finalize(meta,api),/Wait for npm/);
  register();
  assert.ok(!npmReady(meta,info));
  await assert.rejects(finalize(meta,api),/Wait for npm/);
  makeLatest();
  assert.equal(await prepare(meta,api,read,''),'release');
  await finalize(meta,api);
  assert.equal(await prepare(meta,api,read,''),'resume');
  await finalize(meta,api);
  assert.deepEqual(writes,['draft',...releaseFiles(next),'publish']);
});

test('a retry cannot deploy a stale gallery after either channel advances',async t=>{
  const {meta,api,read,makeLatest,info}=releaseFixture(t);
  await prepare(meta,api,read,'');
  makeLatest();
  await finalize(meta,api);
  await checkPublished(meta,api);
  const latest=await api.latest();
  const newer=increase(next,'patch');
  await assert.rejects(checkPublished(meta,{...api,latest:async()=>({...latest,tag_name:'v'+newer})}));
  await assert.rejects(checkPublished(meta,{...api,tag:async()=>({object:{sha:'another commit'}})}));
  info['dist-tags'].latest=newer;
  await assert.rejects(checkPublished(meta,api),/npm has advanced/);
});

test('a foreign tag, draft or npm package cannot be hijacked',async t=>{
  const {api,writes,meta,read,makeLatest,info}=releaseFixture(t);
  await assert.rejects(prepare(meta,{...api,tag:async()=>({object:{sha:'other'}})},read,''),/tag/);
  await assert.rejects(prepare(meta,{...api,find:async()=>({tag_name:'v'+next,target_commitish:'other',draft:true})},read,''),/commit/);
  makeLatest();
  info.versions[next].dist.integrity='wrong';
  await assert.rejects(prepare(meta,api,read,''),/integrity/);
  assert.deepEqual(writes,[]);
});

test('a mismatched upload is never promoted or replaced',async t=>{
  const {api,meta,read,writes,makeLatest}=releaseFixture(t);
  await prepare(meta,api,read,'');
  (await api.release()).assets[0].digest='sha256:changed';
  makeLatest();
  await assert.rejects(prepare(meta,api,read,''),/Digest mismatch/);
  await assert.rejects(finalize(meta,api),/Digest mismatch/);
  assert.deepEqual(writes,['draft',...releaseFiles(next)]);
});

test('release notes use this changelog section only and include the correct download',()=>{
  const notes=releaseNotes(next,'v'+current,'# Notes\n## '+next+'\n\nExample change\n\n## '+current+'\n\nOld change');
  assert.ok(notes.includes('Example change')&&!notes.includes('Old change'));
  assert.ok(notes.includes('/v'+next+'/studio.html'));
});
