import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {digest,integrity,manifest,packageName,verifyFiles} from './release.mjs';

const {name,version}=JSON.parse(fs.readFileSync('package.json'));
function pack(source,directory){
  fs.mkdirSync(directory,{recursive:true});
  const result=spawnSync(process.execPath,[process.env.npm_execpath,'pack',source,'--json','--ignore-scripts','--pack-destination',directory],{encoding:'utf8',windowsHide:true});
  assert.equal(result.status,0,result.stderr);
  const [archive]=Object.values(JSON.parse(result.stdout));
  assert.equal(archive.id,name+'@'+version);
  assert.equal(archive.filename,packageName(version));
  assert.equal(integrity(fs.readFileSync(directory+'/'+archive.filename)),archive.integrity);
  return archive;
}
const archive=pack('.','dist');
const names=new Set(archive.files.map(f=>f.path));
assert.ok(names.has('cli/studio.mjs')&&names.has('skills/frontend-studio/SKILL.md'));
for(const f of names){
  assert.match(f,/^(?:cli\/studio\.mjs|skills\/frontend-studio\/.+|README(?:\.en)?\.md|LICENSE|package\.json|THIRD_PARTY_NOTICES.md)$/);
  assert.ok(!/(?:^|\/)(?:\.env|\.checks|\.git|preferences\.json|backups|__pycache__)(?:\/|$)/.test(f),f);
}
const checksums=[archive.filename,'studio.html'].map(file=>digest(fs.readFileSync('dist/'+file))+'  '+file+'\n').join('');
fs.writeFileSync('dist/SHA256SUMS.txt',checksums);
// The private installer and the public npm launcher have the same name. Keep them separate.
const launcher=pack('./launcher','dist/npm');
assert.deepEqual(launcher.files.map(f=>f.path).sort(),['LICENSE','README.md','cache.mjs','launch.mjs','package.json','release.mjs']);
assert.ok(launcher.files.find(f=>f.path==='launch.mjs').mode&0o111);
const meta=manifest('dist',version,process.env.GITHUB_SHA||'local');
verifyFiles('dist',meta,meta.sha);
fs.writeFileSync('dist/release-manifest.json',JSON.stringify(meta,null,2)+'\n');
console.log('Skill installer:',names.size,'files,',archive.size,'bytes\n'+checksums);
console.log('npm launcher:',launcher.size,'bytes,',launcher.integrity);
