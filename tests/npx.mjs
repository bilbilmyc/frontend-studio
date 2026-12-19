import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const project=process.cwd();
const pkg=JSON.parse(fs.readFileSync('package.json'));
const base=fs.realpathSync(os.tmpdir());
const tmp=fs.mkdtempSync(path.join(base,'studio-npx-'));
const npm=process.env.npm_execpath;
assert.ok(npm,'Run with npm run test:npx');
const npx=path.join(path.dirname(npm),'npx-cli.js');
const skill='skills/frontend-studio',release=pkg.version;
const managed=path.join(tmp,'home'),source=path.join(tmp,'source');
const reader=file=>fs.readFileSync(file,'utf8').trim();
const write=(p,txt)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,txt)};
function isolated(home){
  fs.mkdirSync(home,{recursive:true});
  const env={...process.env,HOME:home,USERPROFILE:home,FRONTEND_STUDIO_HOME:home,
    XDG_CONFIG_HOME:path.join(home,'.config'),XDG_STATE_HOME:path.join(home,'.local/state'),
    CODEX_HOME:path.join(home,'.codex'),CLAUDE_CONFIG_DIR:path.join(home,'.claude'),
    DISABLE_TELEMETRY:'1',DO_NOT_TRACK:'1',CI:'true',GIT_TERMINAL_PROMPT:'0',NO_COLOR:'1',
    npm_config_fund:'false',npm_config_audit:'false',npm_config_fetch_retries:'1'};
  return env;
}
function run(binary,args,cwd,env){
  const p=spawnSync(binary,args,{cwd,env,encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:2000000});
  const log=(p.stdout||'')+(p.stderr||'');
  assert.equal(p.status,0,args[1]+' '+(p.error||'')+'\n'+log.slice(-1800));
  return log;
}
const profile=isolated(managed);
const call=(home,env,...args)=>run(process.execPath,[npx,'--yes',...args],home,env);
function copies(home,want){
  for(const sub of ['.agents','.claude']){
    const dir=path.join(home,sub,skill);
    assert.equal(reader(path.join(dir,'VERSION')),want,dir);
    if(want===release)for(const p of fs.readdirSync(skill,{recursive:true})){
      const file=path.join(skill,p);
      if(fs.statSync(file).isFile())assert.ok(fs.readFileSync(file).equals(fs.readFileSync(path.join(dir,p))),p);
    }
  }
}
function pack(dir){
  const name=run(process.execPath,[npm,'pack','--silent','--pack-destination',tmp],dir,profile).trim().split('\n').at(-1);
  return path.join(tmp,name);
}
function checkInspector(cli,tar){
  const future=path.join(tmp,'new web app');
  const active=path.join(tmp,'existing-web-app');
  write(path.join(active,'package-lock.json'),'{}');
  assert.match(cli(tar,'inspect',future,'--new'),/"manager": "pnpm"/);
  assert.ok(!fs.existsSync(future));
  assert.match(cli(tar,'inspect',active),/"manager": "npm"/);
  assert.deepEqual(fs.readdirSync(active),['package-lock.json']);
}
function previousRelease(file){
  const old=path.resolve(file);
  const legacy={
    'a4567294ea7f13d0dc3a951c1c21f63caffecaac6374a5a74c15705d58d9f908':'1.1.0',
    'd83070de4322698d53c537e6801eb4e1cd480a752fb70707768ee13730c778bc':'1.2.0',
    '052980ff64aa27119e5702d9807e502edac98452a6d92055b7a85b35d5928ebd':'1.3.0'
  }[createHash('sha256').update(fs.readFileSync(old)).digest('hex')];
  assert.ok(legacy,'Expected a known published release');
  const current=pack(project);
  const cli=(tar,...args)=>call(managed,profile,'--package='+tar,'frontend-studio',...args);
  if(legacy==='1.3.0')cli(old,'install','--yes','--agent=both');
  else cli(old,'init');
  copies(managed,legacy);
  const keep=[path.join(managed,'.frontend-studio','preferences.json'),path.join(managed,'.codex','AGENTS.md')];
  const snapshot=()=>keep.map(p=>fs.readFileSync(p));
  write(keep[1],'User edited this file after install.\n');
  const original=snapshot();
  cli(current,'update');copies(managed,release);
  assert.deepEqual(snapshot(),original);
  checkInspector(cli,current);
  assert.match(cli(current,'doctor'),/New web projects: pnpm/);
  cli(current,'restore');copies(managed,legacy);
  assert.deepEqual(snapshot(),original);
  cli(current,'uninstall','--yes');assert.deepEqual(snapshot(),original);
  console.log('Real v'+legacy+' -> '+release+' -> '+legacy+' and uninstall verified. Preferences and edited rules preserved.');
}
function packaged(){
  fs.cpSync('cli',path.join(source,'cli'),{recursive:true});
  fs.cpSync(skill,path.join(source,skill),{recursive:true});
  write(path.join(source,'package.json'),JSON.stringify({...pkg,version:'1.0.0'}));
  write(path.join(source,skill,'VERSION'),'1.0.0\n');
  const old=pack(source),current=pack(project);
  const cli=(tar,...args)=>call(managed,profile,'--package='+tar,'frontend-studio',...args);
  const installLog=cli(old,'install','--agent=both','--yes');
  assert.match(installLog,/Changed: codex, claude/);
  copies(managed,'1.0.0');
  const pref=path.join(managed,'.frontend-studio','preferences.json');
  write(pref,'{"language":"en"}');
  cli(current,'update');copies(managed,release);
  assert.equal(reader(pref),'{"language":"en"}');
  assert.match(cli(current,'doctor'),/verified/);
  checkInspector(cli,current);
  assert.match(cli(current,'init','--agent=both','--yes'),/up to date/);
  cli(current,'restore');copies(managed,'1.0.0');
  cli(current,'uninstall','--yes');
  assert.ok(!fs.existsSync(path.join(managed,'.agents',skill)));
  assert.equal(reader(pref),'{"language":"en"}');
  cli(old,'install','--agent=claude-code','--mode=manual','--yes');
  cli(current,'update');
  const upgraded=path.join(managed,'.claude',skill);
  assert.equal(reader(path.join(upgraded,'VERSION')),release);
  assert.match(reader(path.join(upgraded,'SKILL.md')),/^disable-model-invocation: true$/m);
  assert.ok(!fs.existsSync(path.join(managed,'.agents',skill)));
  assert.ok(!fs.existsSync(path.join(managed,'.codex','AGENTS.md')));
  console.log('Single-client upgrade retained manual invocation and did not install Codex');
  console.log('npx tarballs: synthetic 1.0.0 -> '+release+', both agents, byte verification, preferences, doctor, repeat, restore, uninstall OK');
}
function standard(publicRepo=false){
  const home=path.join(tmp,'skills-home'),env=isolated(home);
  const repo=publicRepo?'bilbilmyc/frontend-studio':'https://example.invalid/fixtures/studio.git';
  const cli=(...args)=>call(home,env,'skills@1.11.0',...args);
  const git=(...args)=>run('git',args,source,env);
  function commit(message){
    git('add','--',skill);
    git('-c','user.name=Fixture','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','commit','-qm',message);
  }
  if(!publicRepo){
    env.GIT_CONFIG_GLOBAL=path.join(home,'gitconfig');
    write(env.GIT_CONFIG_GLOBAL,'[url "'+pathToFileURL(source).href+'"]\n  insteadOf = '+repo+'\n[core]\n  autocrlf = false\n');
    git('init','-qb','main');commit('fixture v1');
  }
  const add=['add',repo,'--skill','frontend-studio','-g','-a','codex','-a','claude-code','--copy','-y'];
  const log=cli(...add);
  const lock=path.join(env.XDG_STATE_HOME,'skills','.skill-lock.json');
  assert.ok(fs.existsSync(lock),log.slice(-1200));
  copies(home,publicRepo?release:'1.0.0');
  assert.ok(JSON.parse(reader(lock)).skills['frontend-studio']);
  if(!publicRepo){
    fs.cpSync(skill,path.join(source,skill),{recursive:true,force:true});
    commit('fixture v2');
  }
  const check=cli('update','frontend-studio','-g','-y');
  try{copies(home,release)}catch(e){console.error(check.slice(-1500));throw e}
  console.log('npx skills: '+(publicRepo?'public install and update check':'local Git upgrade 1.0.0 -> '+release)+' verified in both locations');
}
function hosted(){
  const npmMajor=Number(process.env.npm_config_user_agent?.match(/npm\/(\d+)/)?.[1]||0);
  const allow=npmMajor>=12?['--allow-remote=root']:[];
  const cli=(tar,...args)=>call(managed,profile,...allow,'--package='+tar,'frontend-studio',...args);
  const base='https://github.com/bilbilmyc/frontend-studio/releases/download/v'+release+'/frontend-studio-'+release+'.tgz';
  cli(base,'install','--agent=both','--yes');copies(managed,release);
  checkInspector(cli,base);
  assert.match(cli(base,'update'),/up to date/);
  assert.match(cli(base,'doctor'),/verified/);
  console.log('Public release tarball: npx install/update/doctor OK');
}
try{
  if(process.argv.includes('--public')){hosted();standard(true)}
  else if(process.argv.includes('--previous'))previousRelease(process.argv[process.argv.indexOf('--previous')+1]);
  else if(process.argv.includes('--live-skills'))standard(true);
  else if(process.argv.includes('--fixture')){fs.cpSync(skill,path.join(source,skill),{recursive:true});write(path.join(source,skill,'VERSION'),'1.0.0\n');standard()}
  else{packaged();standard()}
}finally{
  assert.equal(path.dirname(fs.realpathSync(tmp)),base);
  assert.ok(path.basename(tmp).startsWith('studio-npx-'));
  fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:300});
}
