import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const res=spawnSync(process.execPath,[process.env.npm_execpath,'pack','--json','--pack-destination','dist'],{encoding:'utf8',windowsHide:true});
assert.equal(res.status,0,res.stderr);
const [archive]=Object.values(JSON.parse(res.stdout));
const names=new Set(archive.files.map(f=>f.path));
assert.ok(names.has('cli/studio.mjs')&&names.has('skills/frontend-studio/SKILL.md'));
for(const f of names){
  assert.match(f,/^(?:cli\/studio\.mjs|skills\/frontend-studio\/.+|README(?:\.en)?\.md|LICENSE|package\.json|THIRD_PARTY_NOTICES.md)$/);
  assert.ok(!/(?:^|\/)(?:\.env|\.checks|\.git|preferences\.json|backups|__pycache__)(?:\/|$)/.test(f),f);
}
const checksums=[archive.filename,'studio.html'].map(name=>{
  const data=fs.readFileSync('dist/'+name);
  return createHash('sha256').update(data).digest('hex')+'  '+name+'\n';
}).join('');
fs.writeFileSync('dist/SHA256SUMS.txt',checksums);
console.log('Skill installer:',names.size,'files,',archive.size,'bytes\n'+checksums);
