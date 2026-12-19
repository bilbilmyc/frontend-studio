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
  const project=abs('project');
  put('project/.git/HEAD','ref: refs/heads/main\n');
  function invoke(args,input='',expected=0,cwd=project){
    const proc=spawnSync(process.execPath,[cli,...args],{cwd,input,encoding:'utf8',windowsHide:true,env:{...process.env,FRONTEND_STUDIO_HOME:home}});
    assert.equal(proc.status,expected,proc.stderr+proc.stdout);
    return proc.stdout+proc.stderr;
  }
  const run=(...args)=>invoke(args);
  const fails=(...args)=>invoke(args,'',1);
  const exists=p=>fs.existsSync(abs(p));
  const read=p=>fs.readFileSync(abs(p),'utf8');
  function protect(){
    const files=[agentFile,override,'AGENTS.md','project/AGENTS.md','project/AGENTS.override.md',
      policy,'.agents/skills/frontend-ui-engineering/agents/openai.yaml',
      'project/.agents/skills/frontend-design/agents/openai.yaml','project/.claude/skills/other/SKILL.md',
      '.claude/CLAUDE.md','.claude/skills/other/SKILL.md'];
    for(const file of files){
      put(file,initial+'# untouched '+file+'\npolicy: { allow_implicit_invocation: true }\n');
      if(file.endsWith('.yaml'))put(path.relative(home,path.resolve(abs(file),'../../SKILL.md')),'example');
    }
    function snapshot(){return files.map(file=>[file,read(file),fs.statSync(abs(file)).mtimeMs])}
    const original=snapshot();
    return ()=>assert.deepEqual(snapshot(),original);
  }
  return {put,run,abs,exists,read,invoke,fails,protect,project};
}
const agentFlag='--agent=both';
const auto=['--yes',agentFlag];
const xml=key=>key+'/agents/openai.yaml';
const md=key=>key+'/SKILL.md';

test('installer asks for all three choices, confirms, and changes only selected project copies',t=>{
  const {invoke,exists,read,protect,run}=fixture(t);
  const verify=protect();
  const args=['install'];
  const menu=invoke(args,'3\n2\n2\ny\n');
  for(const part of ['选择安装目标','选择安装范围','选择调用方式','确认安装'])assert.ok(menu.includes(part));
  assert.ok(!exists(codex)&&!exists(claude)&&!exists(preferences));
  const c='project/'+codex,d='project/'+claude;
  assert.match(read(xml(c)),/allow_implicit_invocation: false/);
  assert.match(read(md(d)),/^disable-model-invocation: true$/m);
  assert.doesNotMatch(read(md(c)),/^disable-model-invocation:/m);
  assert.match(read(xml(d)),/allow_implicit_invocation: true/);
  assert.match(run('update'),/up to date/);
  assert.match(run('doctor'),/verified manual/);
  verify();
  invoke(['uninstall'],'2\n1\ny\n');
  assert.ok(!exists(c)&&exists(d));
  assert.match(run('update'),/up to date/);assert.ok(!exists(c));
  run('uninstall','--yes');
  assert.ok(!exists(d));verify();
});
test('install and init cancellation, EOF, retired option, invalid inputs and preview are write-free',t=>{
  const {invoke,run,fails,exists}=fixture(t);
  for(const cmd of ['install','init']){
    for(const lines of ['','q\n','1\n0\n','3\n1\n2\nn\n','1\n1\n1\n'])assert.match(invoke([cmd],lines),/已取消/);
    assert.match(run(cmd,...auto,'--dry-run'),/Would change: codex, claude/);
    fails(cmd,'--configure-only');
    fails(cmd,'--scope=somewhere');
    fails(cmd,'--mode=other');
  }
  for(const f of [codex,claude,'.frontend-studio',agentFile,'project/.agents','project/.claude'])assert.ok(!exists(f),f);
});
test('init alias and update keep only the previously selected client and manual policy',t=>{
  const {invoke,run,exists,read,put,protect}=fixture(t);
  const verify=protect();
  invoke(['init'],'2\n1\n2\n\n');
  assert.ok(exists(claude)&&!exists(codex));
  assert.equal(JSON.parse(read(preferences)).packageManager,'pnpm');
  put(preferences,'{"language":"en","density":"compact"}');
  assert.match(run('update'),/up to date/);
  assert.match(read(md(claude)),/disable-model-invocation: true/);
  assert.match(run('doctor'),/verified manual/);
  run('uninstall','--yes');
  assert.equal(read(preferences),'{"language":"en","density":"compact"}');
  assert.ok(!exists(claude)&&!exists(codex));
  verify();
});
test('all 12 client, scope and invocation combinations and default selections',t=>{
  const {run,read,exists,invoke}=fixture(t);
  for(const agent of ['codex','claude-code','both'])for(const scope of ['user','project'])for(const mode of ['auto','manual']){
    run('install','--yes','--agent='+agent,'--scope='+scope,'--mode='+mode);
    const prefix=scope==='project'?'project/':'';
    const c=prefix+codex,d=prefix+claude;
    assert.equal(exists(c),agent!=='claude-code');assert.equal(exists(d),agent!=='codex');
    if(exists(c))assert.equal(read(xml(c)).includes('allow_implicit_invocation: false'),mode==='manual');
    if(exists(d))assert.equal(read(md(d)).includes('disable-model-invocation: true'),mode==='manual');
    run('uninstall','--scope='+scope,'--yes');
    assert.ok(!exists(c)&&!exists(d));
  }
  invoke(['install'],'\n\n\n\n');
  assert.ok(exists(codex)&&!exists(claude));
  assert.match(read(xml(codex)),/allow_implicit_invocation: true/);
  assert.ok(!exists(agentFile)&&!exists(override)&&!exists('project/AGENTS.md')&&!exists(design));
});
test('coexisting scopes, subdirectory detection, mixed modes and selective rollback',t=>{
  const {run,read,put,invoke,abs,exists,protect}=fixture(t);
  const verify=protect();
  run('install',...auto);
  run('config','--mode=manual','--agent=claude-code');
  run('install','--yes','--scope=project','--agent=codex','--mode=manual');
  put('project/src/app.ts','');
  assert.match(invoke(['update'],'',0,abs('project/src')),/当前项目/);
  assert.match(run('update','--scope=user'),/up to date/);
  assert.match(read(xml(codex)),/allow_implicit_invocation: true/);
  assert.match(read(md(claude)),/disable-model-invocation: true/);
  assert.match(read(xml('project/'+codex)),/allow_implicit_invocation: false/);
  run('config','--scope=project','--mode=auto');
  assert.match(read(xml('project/'+codex)),/allow_implicit_invocation: true/);
  run('restore','--scope=project');
  assert.match(read(xml('project/'+codex)),/allow_implicit_invocation: false/);
  run('uninstall','--scope=user','--agent=codex','--yes');
  assert.ok(!exists(codex)&&exists(claude)&&exists('project/'+codex));
  run('restore','--scope=user');
  assert.doesNotMatch(read(md(claude)),/disable-model-invocation/);
  verify();
});
test('legacy rules are ignored even if historical paths point outside this profile',t=>{
  const {run,put,read,exists,protect}=fixture(t);
  const verify=protect();
  run('install',...auto);
  const ledger='.frontend-studio/history.json';
  const history=JSON.parse(read(ledger));
  for(const key of ['rules','overrides','design','engineering']){
    history[0].items.push({key,target:'/unrelated/path',before:null,after:'old'});
  }
  put(ledger,JSON.stringify(history));
  run('update');
  run('uninstall','--yes');
  assert.ok(!exists(codex)&&!exists(claude));
  verify();
});
test('explicit personal preferences are validated and kept outside project installs',t=>{
  const {run,read,fails,put,abs}=fixture(t);
  run('install','--yes');
  run('config','--set=packageManager=yarn');
  run('config','--set=preferredStyles=["linear","oriental","stripe"]');
  for(const density of ['spacious','comfortable','standard','compact','dense','adaptive']){
    run('config','--set=density='+density);
    assert.equal(JSON.parse(read(preferences)).density,density);
  }
  fails('config','--set=density=unknown');
  fails('config','--set=preferredStyles=["unknown"]');
  run('update');
  assert.equal(JSON.parse(run('inspect',abs('new'),'--new')).manager,'yarn');
  const pref=read(preferences);
  fails('config','--set=packageManager=other');
  fails('config','--set=path=/somewhere');
  assert.equal(read(preferences),pref);
  put(preferences,'{"appearance":"invalid"}');
  assert.match(fails('doctor'),/Invalid preferences/);
});
test('reject unexpected paths, nested links, local edits, downgrade and corrupt backups',t=>{
  const {put,read,run,exists,fails,abs,protect}=fixture(t);
  const verify=protect();
  fails('update');
  put(md(codex),'---\nname: frontend-studio\n---\n');
  put(codex+'/VERSION','9.0.0');fails('install',...auto);
  put(codex+'/VERSION','1.0.0');put('other/file','untouched');
  fs.mkdirSync(path.dirname(abs(claude)),{recursive:true});
  fs.symlinkSync(abs('other'),abs(claude),process.platform==='win32'?'junction':'dir');
  fails('install',...auto);
  assert.equal(read(codex+'/VERSION'),'1.0.0');
  run('install','--yes');
  const h=JSON.parse(read('.frontend-studio/history.json'));
  put('.frontend-studio/backups/'+h[0].id+'/codex/VERSION','wrong');
  fails('restore');assert.equal(read(codex+'/VERSION').trim(),v);
  put(codex+'/my-edit','preserve');
  fails('update');fails('uninstall','--yes');
  assert.ok(exists(codex+'/my-edit'));verify();
});
test('hand-installed older copies with embedded rules or another skill are never replaced',t=>{
  const {put,read,exists,fails,abs}=fixture(t);
  for(const file of ['AGENTS.md','sub/agents.override.md','CLAUDE.md','nested/SKILL.md']){
    put(md(codex),'---\nname: frontend-studio\n---\nold\n');
    put(codex+'/VERSION','1.0.0');
    put(codex+'/'+file,initial);
    assert.match(fails('install',...auto),/protected file/);
    assert.equal(read(codex+'/'+file),initial);
    assert.equal(read(codex+'/VERSION'),'1.0.0');
    assert.ok(!exists(claude)&&!exists('.frontend-studio'));
    fs.unlinkSync(abs(codex+'/'+file));
  }
});
