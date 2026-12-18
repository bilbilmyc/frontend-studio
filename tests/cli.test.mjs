import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli/studio.mjs',import.meta.url));
const v=fs.readFileSync('skills/frontend-studio/VERSION','utf8').trim();
const codex='.agents/skills/frontend-studio',claude='.claude/skills/frontend-studio';
const agentFile='.codex/AGENTS.md',override='.codex/AGENTS.override.md',preferences='.frontend-studio/preferences.json';
const design='.agents/skills/frontend-design',policy=design+'/agents/openai.yaml';
const initial='## Other instructions\r\nKeep existing behavior.\r\n';
function fixture(t){
  const base=fs.realpathSync(os.tmpdir());
  const home=fs.mkdtempSync(path.join(base,'studio-测试-'));
  t.after(()=>{
    assert.equal(path.dirname(fs.realpathSync(home)),base);
    assert.ok(path.basename(home).startsWith('studio-测试-'));
    fs.rmSync(home,{recursive:true,force:true});
  });
  const abs=p=>path.join(home,p);
  function put(p,data){fs.mkdirSync(path.dirname(abs(p)),{recursive:true});fs.writeFileSync(abs(p),data)}
  function run(...args){
    const expected=args[0]==='fails'?1:0;
    if(expected)args.shift();
    const proc=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',windowsHide:true,env:{...process.env,FRONTEND_STUDIO_HOME:home}});
    assert.equal(proc.status,expected,proc.stderr+proc.stdout);
    return proc.stdout+proc.stderr;
  }
  return {put,run,abs,exists:p=>fs.existsSync(abs(p)),read:p=>fs.readFileSync(abs(p),'utf8')};
}
test('preview, init and repeat preserve unrelated instructions and preference edits',t=>{
  const {put,read,exists,run}=fixture(t);
  put(agentFile,initial);
  put(design+'/SKILL.md','test');
  put(policy,'interface:\n  display_name: "Design"\npolicy:\n  allow_implicit_invocation: true # user\n');
  run('init','--dry-run');
  assert.equal(read(agentFile),initial);assert.ok(!exists(preferences)&&!exists(codex));
  run('init');
  for(const where of [codex,claude])assert.equal(read(where+'/VERSION').trim(),v);
  assert.ok(read(agentFile).startsWith(initial));
  assert.equal(read(agentFile).split('<!-- frontend-studio:begin -->').length,2);
  assert.match(read(policy),/false # user/);
  assert.match(read(policy),/display_name/);
  put(preferences,'{"density":"compact"}');
  assert.match(run('init'),/up to date/);
  assert.match(run('update'),/up to date/);
  assert.match(run('doctor'),/verified/);
  assert.equal(JSON.parse(read(preferences)).density,'compact');
  run('uninstall','--dry-run');
  assert.ok(exists(codex));
  run('uninstall');
  assert.equal(read(agentFile),initial);
  assert.match(read(policy),/true # user/);
  assert.ok(exists(preferences)&&!exists(codex)&&!exists(claude));
});
test('upgrade a legacy profile and restore byte-identical old files',t=>{
  const {put,read,run,exists}=fixture(t);
  put(codex+'/SKILL.md','---\nname: frontend-studio\n---\nlegacy');
  put(codex+'/assets/presets/apple/tokens.css','/* frontend-studio v1.0.0 | apple */');
  put(codex+'/user.txt','my original');
  put(override,initial);
  run('update','--agent=codex');
  assert.ok(!exists(agentFile)&&!exists(claude));
  assert.match(read(override),/frontend-studio/);
  assert.ok(!exists(codex+'/user.txt'));
  run('restore');
  assert.equal(read(override),initial);
  assert.equal(read(codex+'/user.txt'),'my original');
  assert.ok(!exists(codex+'/VERSION'));
});
test('configuration only, selective installs and restoring a chain',t=>{
  const {put,read,run,exists}=fixture(t);
  run('fails','update');
  run('fails','init','--configure-only');
  put(codex+'/SKILL.md','existing');
  run('init','--configure-only','--agent=codex');
  assert.equal(read(codex+'/SKILL.md'),'existing');
  run('init','--agent=claude-code');
  assert.ok(exists(agentFile)&&exists(claude));
  run('restore');assert.ok(exists(agentFile)&&!exists(claude));
  run('uninstall');assert.ok(!exists(agentFile)&&exists(codex));
});
test('reject later edits, ambiguous policy and unknown skill before writing',t=>{
  const {put,read,run,exists}=fixture(t);
  put(design+'/SKILL.md','test');put(policy,'policy: {enabled: true}');
  run('fails','init');assert.ok(!exists(codex)&&!exists(agentFile));
  put(policy,'interface:\n  display_name: "Design"\n');
  put(claude+'/SKILL.md','unrecognized');
  run('fails','init');assert.ok(!exists(codex));
  run('init','--agent=codex');
  const edit=read(agentFile)+'\nNew work\n';
  put(agentFile,edit);
  run('fails','uninstall');assert.equal(read(agentFile),edit);
  put(codex+'/modified','user file');
  run('fails','update','--agent=codex');assert.ok(exists(codex+'/modified'));
  run('fails','doctor','--agent=codex');
});
test('old location, backup corruption, newer version and link guards',t=>{
  const {abs,put,read,run,exists}=fixture(t);
  put(codex+'/SKILL.md','---\nname: frontend-studio\n---\n');
  put(codex+'/VERSION','9.0.0');run('fails','init');
  put(codex+'/VERSION','1.0.0');put('other/file','untouched');
  fs.mkdirSync(path.dirname(abs(claude)),{recursive:true});
  fs.symlinkSync(abs('other'),abs(claude),process.platform==='win32'?'junction':'dir');
  run('fails','init');assert.ok(!exists(agentFile));assert.equal(read('other/file'),'untouched');
  run('init','--agent=codex');
  const h=JSON.parse(read('.frontend-studio/history.json'));
  put('.frontend-studio/backups/'+h[0].id+'/codex/VERSION','wrong');
  run('fails','restore');assert.equal(read(codex+'/VERSION').trim(),v);
});
test('doctor reports unsupported preferences without rewriting them',t=>{
  const {put,read,run}=fixture(t);
  run('init','--agent=claude-code');
  put(preferences,'{"appearance":"purple"}');
  assert.match(run('fails','doctor','--agent=claude-code'),/Invalid preferences/);
  assert.equal(read(preferences),'{"appearance":"purple"}');
});
test('personal tool applies to new projects and is retained on repeated install',t=>{
  const {put,read,run,abs}=fixture(t);
  run('init');
  assert.equal(JSON.parse(read(preferences)).packageManager,'pnpm');
  put(preferences,'{"packageManager":"yarn","language":"en"}');
  run('update');
  assert.match(run('doctor'),/New web projects: yarn/);
  assert.equal(JSON.parse(run('inspect',abs('new'),'--new')).manager,'yarn');
  put('existing/bun.lock','');
  assert.equal(JSON.parse(run('inspect',abs('existing'))).manager,'bun');
  assert.equal(read(preferences),'{"packageManager":"yarn","language":"en"}');
  put(preferences,'{"packageManager":"invalid"}');
  assert.match(run('fails','doctor'),/packageManager/);
});
