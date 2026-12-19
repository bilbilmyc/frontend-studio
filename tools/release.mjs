import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {compare,parts} from './version.mjs';

export const repo='bilbilmyc/frontend-studio';
export const name='frontend-studio';
export const site='https://bilbilmyc.github.io/frontend-studio/';
export const registry='https://registry.npmjs.org/';
export const digest=(data,algo='sha256')=>createHash(algo).update(data).digest(algo==='sha512'?'base64':'hex');
export const packageName=v=>name+'-'+v+'.tgz';
export const releaseFiles=v=>[packageName(v),'studio.html','SHA256SUMS.txt'];
export const integrity=bytes=>'sha512-'+digest(bytes,'sha512');

export function manifest(root,version,sha){
  parts(version);
  const file=key=>fs.readFileSync(path.join(root,key));
  const assets=Object.fromEntries(releaseFiles(version).map(key=>[key,digest(file(key))]));
  const launcher=integrity(file('npm/'+packageName(version)));
  const html=file('site/index.html');
  for(const data of [html,file('studio.html')]){
    const themes=JSON.parse(data.toString().match(/<script id="styles" type="application\/json">(.+?)<\/script>/)[1]);
    assert.ok(themes.length>0 && themes.every(css=>css.startsWith('/* frontend-studio v'+version+' | ')));
  }
  const pages={'index.html':digest(html)};
  for(const image of fs.readdirSync(path.join(root,'site/images'))){
    pages['images/'+image]=digest(file('site/images/'+image));
  }
  return {version,sha,assets,launcher,pages};
}

export function verifyFiles(root,meta,sha){
  assert.equal(meta.sha,sha,'Artifacts belong to a different commit');
  parts(meta.version);
  const get=file=>fs.readFileSync(path.join(root,file));
  const files=releaseFiles(meta.version);
  assert.deepEqual(Object.keys(meta.assets).sort(),[...files].sort());
  for(const file of files)assert.equal(digest(get(file)),meta.assets[file],file);
  assert.equal(get(files[2]).toString(),files.slice(0,2).map(f=>meta.assets[f]+'  '+f+'\n').join(''));
  assert.equal(integrity(get('npm/'+files[0])),meta.launcher,'Wrong npm launcher artifact');
}

// All version comparisons include the major and minor components. Never move latest backwards.
export function plan(meta,latest,npm,probe=false){
  assert.ok(!latest.draft&&!latest.prerelease&&/^v\d/.test(latest.tag_name));
  const github=latest.tag_name.slice(1),current=npm['dist-tags'].latest;
  const g=compare(meta.version,github),n=compare(meta.version,current);
  assert.ok(g>=0 && n>=0,'A newer release already exists. Refusing to downgrade.');
  if(probe)return 'probe';
  if(g===0 && latest.target_commitish!==meta.sha){
    assert.equal(n,0,'Channels differ. Resume the workflow for the original release commit.');
    return 'current';
  }
  const pkg=npm.versions[meta.version];
  if(pkg)assert.equal(pkg.dist.integrity,meta.launcher,'npm integrity mismatch: this version belongs to another build');
  if(!n)assert.ok(pkg,'Inconsistent npm metadata');
  if(g===0)return 'resume';
  return 'release';
}

export function missingAssets(meta,release){
  assert.equal(release.tag_name,'v'+meta.version);
  assert.equal(release.target_commitish,meta.sha,'Release points to another commit');
  assert.equal(release.prerelease,false);
  const missing=new Set(releaseFiles(meta.version));
  for(const asset of release.assets){
    assert.ok(missing.delete(asset.name),'Unexpected release asset '+asset.name);
    assert.equal(asset.state,'uploaded',asset.name);
    assert.equal(asset.digest,'sha256:'+meta.assets[asset.name],'Digest mismatch for '+asset.name);
  }
  if(!release.draft)assert.equal(missing.size,0,'Published release is incomplete');
  return [...missing];
}

export function releaseNotes(version,previous,changelog){
  const section=changelog.split(/^##\s+/m).find(s=>s.split(/\r?\n/,1)[0].trim()===version);
  const summary=section?.split(/\r?\n/).slice(1).join('\n').trim();
  const base='https://github.com/'+repo;
  const code=value=>'`'+value+'`';
  const tag='v'+version;
  return [
    summary || '更新内容见[完整变更]('+base+'/compare/'+previous+'...'+tag+')。',
    '[在线图库]('+site+') · [离线图库]('+base+'/releases/download/'+tag+'/studio.html) · [完整变更]('+base+'/compare/'+previous+'...'+tag+')',
    '首次安装用 '+code('npx frontend-studio install')+'，已有安装用 '+code('npx frontend-studio update')+'。完成后打开新会话。',
    '运行 '+code('npx frontend-studio doctor')+' 可核对安装版本和调用方式。'
  ].join('\n\n');
}

export async function prepare(meta,api,read,changelog,probe=false){
  const latest=await api.latest();
  const mode=plan(meta,latest,await api.npm(),probe);
  if(mode==='current'||mode==='probe')return mode;
  const tag='v'+meta.version;
  const ref=await api.tag(tag);
  if(ref)assert.equal(ref.object.sha,meta.sha,'The git tag is already used by another commit');
  if(mode==='resume'){
    assert.ok(ref,'Published tag missing');
    missingAssets(meta,latest);
    return mode;
  }
  let draft=await api.find(tag);
  if(!draft)draft=await api.create({
    tag_name:tag,target_commitish:meta.sha,name:'Frontend Studio '+meta.version,
    body:releaseNotes(meta.version,latest.tag_name,changelog),draft:true,prerelease:false
  });
  assert.ok(draft.draft,'An existing non-latest release needs review');
  for(const key of missingAssets(meta,draft))await api.upload(draft.id,key,read(key));
  const checked=await api.release(draft.id);
  assert.ok(checked.draft);
  assert.deepEqual(missingAssets(meta,checked),[]);
  return mode;
}

export async function finalize(meta,api){
  const tag='v'+meta.version;
  const draft=await api.find(tag);
  assert.ok(draft,'Release draft missing');
  assert.deepEqual(missingAssets(meta,draft),[]);
  assert.ok(npmReady(meta,await api.npm()),'Wait for npm before making GitHub latest');
  const latest=await api.latest();
  assert.ok(compare(latest.tag_name.slice(1),meta.version)<=0,'GitHub has advanced');
  const ref=await api.tag(tag);
  if(ref)assert.equal(ref.object.sha,meta.sha);
  if(draft.draft)await api.publish(draft.id);
  await checkPublished(meta,api);
}

// A retry of only the Pages job can happen after a newer release has already finished.
export async function checkPublished(meta,api){
  const published=await api.latest();
  assert.ok(!published.draft&&!published.prerelease);
  missingAssets(meta,published);
  assert.equal((await api.tag('v'+meta.version)).object.sha,meta.sha);
  assert.ok(npmReady(meta,await api.npm()),'npm latest does not match the gallery');
}

export function npmReady(meta,info){
  const current=info['dist-tags'].latest;
  assert.ok(compare(current,meta.version)<=0,'npm has advanced');
  const pkg=info.versions[meta.version];
  if(!pkg)return false;
  assert.equal(pkg.dist.integrity,meta.launcher,'Unexpected npm package integrity');
  return current===meta.version;
}
