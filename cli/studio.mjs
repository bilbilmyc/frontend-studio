#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline';
import {defaultManager, managers, runInspection} from '../skills/frontend-studio/scripts/inspect_project.mjs';

const name='frontend-studio';
const bundle=fileURLToPath(new URL('../skills/frontend-studio/',import.meta.url));
const text=file=>fs.readFileSync(file,'utf8');
const version=text(path.join(bundle,'VERSION')).trim();
const [input='help',...flags]=process.argv.slice(2);
const command=input==='init'?'install':input;
const isolated=process.env.FRONTEND_STUDIO_HOME;
const home=path.resolve(isolated||os.homedir());
const claude=path.resolve(!isolated&&process.env.CLAUDE_CONFIG_DIR||path.join(home,'.claude'));
const base=path.join(home,'.frontend-studio');
const personal=path.join(base,'preferences.json');
const exists=p=>!!fs.lstatSync(p,{throwIfNoEntry:false});
const log=(...a)=>console.log(...a);
const fail=message=>{throw Error(message)};
const all=['codex','claude'];
const labels={codex:'Codex',claude:'Claude Code'};
const modes={auto:'按任务自动匹配',manual:'仅手动调用'};
const scopeLabels={user:'当前用户',project:'当前项目'};
const help=[
  'Frontend Studio '+version,
  '  install (alias: init) [--agent=codex|claude-code|both] [--scope=user|project] [--mode=auto|manual] [--yes] [--dry-run]',
  '  update|doctor [--scope=user|project] [--agent=codex|claude-code|both]',
  '  config [--scope=user|project] [--agent=codex|claude-code|both] [--mode=auto|manual] | --set=key=value',
  '  uninstall [--agent=codex|claude-code|both] [--scope=user|project] [--yes] [--dry-run]',
  '  restore [--scope=user|project] [--dry-run]',
  '  inspect <directory> [--new] [--manager=pnpm|npm|yarn|bun] | <directory> --standalone',
  '  install 和 uninstall 默认交互确认。自动化时使用 --yes。update 仅更新已管理的安装。'
].join('\n');

function options(){
  const allowed={
    install:['agent','scope','mode','yes','dry-run'],
    update:['agent','scope','dry-run'],doctor:['agent','scope'],
    config:['agent','scope','mode','set','dry-run'],
    uninstall:['agent','scope','dry-run','yes'],restore:['scope','dry-run']
  };
  if(!Object.hasOwn(allowed,command))fail(help);
  const result={};
  for(const flag of flags){
    if(flag==='--configure-only')fail('--configure-only 已移除。全局规则和其他技能由你自行管理。');
    const [,key,value]=/^--([\w-]+)(?:=(.*))?$/.exec(flag)??[];
    if(!allowed[command].includes(key)||Object.hasOwn(result,key))fail('Invalid option: '+flag);
    const bool=['yes','dry-run'].includes(key);
    if(bool?value!==undefined:!value)fail('Invalid option: '+flag);
    result[key]=bool||value;
  }
  if(result.agent&&!['codex','claude-code','both'].includes(result.agent))fail('Invalid agent');
  if(result.scope&&!Object.hasOwn(scopeLabels,result.scope))fail('Invalid scope');
  if(result.mode&&!Object.hasOwn(modes,result.mode))fail('Invalid mode');
  if(result.set&&(result.agent||result.scope||result.mode))fail('Personal preferences are independent of install scope.');
  return result;
}
function guard(p){
  for(let x=path.resolve(p);path.dirname(x)!==x;x=path.dirname(x)){
    if(fs.lstatSync(x,{throwIfNoEntry:false})?.isSymbolicLink())fail('Refusing link or junction at '+x);
  }
}
function projectRoot(){
  const cwd=process.cwd();
  for(let dir=cwd;path.dirname(dir)!==dir;dir=path.dirname(dir)){
    if(exists(path.join(dir,'.git')))return dir;
  }
  return cwd;
}
function profile(scope){
  const root=scope==='project'?projectRoot():home;
  const ident=process.platform==='win32'?root.toLowerCase():root;
  const state=scope==='user'?base:path.join(base,'projects',createHash('sha256').update(ident).digest('hex'));
  const targets={
    codex:path.join(root,'.agents','skills',name),
    claude:path.join(scope==='user'?claude:path.join(root,'.claude'),'skills',name)
  };
  return {scope,root,state,history:path.join(state,'history.json'),targets};
}
function validateProfile(p){
  const paths=Object.values(p.targets);
  if(p.scope==='project'&&(p.root===home||path.dirname(p.root)===p.root||
      paths.some(dir=>Object.values(profile('user').targets).includes(dir))))
    fail('Choose a project directory distinct from your user home and filesystem root.');
  if(paths[0]===paths[1])fail('Overlapping skill destinations.');
  guard(p.history);
}
function loadHistory(p){
  validateProfile(p);
  if(!exists(p.history))return [];
  const raw=JSON.parse(text(p.history));
  if(!Array.isArray(raw))fail('Invalid setup history');
  return raw.map(entry=>{
    if(!/^\d+-[a-f0-9-]{36}$/.test(entry.id)||!Array.isArray(entry.items))fail('Invalid setup transaction');
    // Old releases also tracked unrelated configuration. Never use those paths, even during rollback.
    const items=entry.items.filter(item=>!['rules','overrides','design','engineering'].includes(item.key));
    const seen=new Set();
    for(const item of items){
      if(!all.includes(item.key)||seen.has(item.key)||p.targets[item.key]!==item.target)
        fail('Invalid install location or changed profile. Check the original installation.');
      seen.add(item.key);
      if(![item.before,item.after].every(x=>x===null||/^[0-9a-f]{64}$/.test(x)))fail('Invalid backup state.');
    }
    return {...entry,items};
  }).filter(e=>e.items.length);
}
function last(entries,key){return entries.flatMap(e=>e.items).findLast(i=>i.key===key)}
function selection(agent,defaults){
  if(!agent)return defaults;
  return agent==='both'?all:[agent==='claude-code'?'claude':'codex'];
}
function variant(key,mode){
  if(mode==='auto')return new Map();
  const codex=key==='codex';
  const rel=codex?'/agents/openai.yaml':'/SKILL.md';
  const before=text(path.join(bundle,rel));
  const after=codex?before.replace(/^(  allow_implicit_invocation:\s*)true$/m,'$1false')
    :before.replace(/^---\r?\n/,'---\ndisable-model-invocation: true\n');
  if(before===after)fail('Missing invocation policy in the bundled skill.');
  return new Map([[rel,after]]);
}
function appliedMode(dir,key){
  const file=path.join(dir,key==='codex'?'agents/openai.yaml':'SKILL.md');
  if(!exists(file))return 'auto';
  const src=text(file);
  const manual=key==='codex'?/^\s*allow_implicit_invocation:\s*false\s*$/m.test(src):
    /^disable-model-invocation:\s*true\s*$/m.test(src.split(/^---\s*$/m)[1]??'');
  return manual?'manual':'auto';
}
function hashTree(p,edits=new Map()){
  if(!exists(p))return null;
  const hash=createHash('sha256');
  function walk(file,rel){
    // A legacy, untracked installation may contain user instructions or another skill.
    if(/\/(?:AGENTS(?:\.override)?|CLAUDE)\.md$/i.test(rel)||
       (rel!=='/SKILL.md'&&/\/SKILL\.md$/i.test(rel)))
      fail('Refusing to replace a protected file: '+file);
    const stat=fs.lstatSync(file);
    if(stat.isSymbolicLink())fail('Refusing nested link: '+file);
    if(stat.isDirectory()){
      for(const child of fs.readdirSync(file).sort())walk(path.join(file,child),rel+'/'+child);
    }else if(stat.isFile()){
      hash.update(JSON.stringify(rel)).update(createHash('sha256').update(edits.get(rel)??fs.readFileSync(file)).digest());
    }else fail('Unsupported entry: '+file);
  }
  walk(p,'');
  return hash.digest('hex');
}
function atomic(file,bytes){
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  const tmp=file+'.'+randomUUID()+'.tmp';
  fs.writeFileSync(tmp,bytes,{flag:'wx',mode:0o600});
  fs.renameSync(tmp,file);
}
function installedVersion(dir){
  if(exists(path.join(dir,'VERSION')))return text(path.join(dir,'VERSION')).trim();
  if(exists(path.join(dir,'assets/presets/apple/tokens.css')))
    return text(path.join(dir,'assets/presets/apple/tokens.css')).match(/frontend-studio v([\d.]+)/)?.[1];
}
function validatePreferences(pref){
  if(!pref||Array.isArray(pref)||typeof pref!=='object')fail('Expected an object');
  const choices={
    packageManager:managers,
    language:['zh-CN','en','bilingual','adaptive'],
    density:JSON.parse(text(path.join(bundle,'assets/catalog.json'))).densities.map(([key])=>key),
    appearance:['adaptive','light','dark','system','both'],
    icons:['auto','lucide','tabler','material','phosphor'],
    emoji:['off','restricted','expressive'],
    decorativeMetrics:[true,false],verifyScreenshots:[true,false]
  };
  const presets=fs.readdirSync(path.join(bundle,'assets','presets'));
  for(const [key,value] of Object.entries(pref)){
    if(key==='preferredStyles'){
      if(!Array.isArray(value)||!value.every(x=>presets.includes(x)))fail('Check preferredStyles');
    }else if(!Object.hasOwn(choices,key)||!choices[key].includes(value))fail('Unknown preference or value for '+key);
  }
}

function backupSource(p,entry,item){
  if(item.before===null)return null;
  const source=path.join(p.state,'backups',entry.id,item.key);
  guard(source);
  if(hashTree(source)!==item.before)fail('Backup verification failed for '+item.key);
  return source;
}
function transact(p,plans,entries,remember,dry){
  if(!plans.length){log('Already up to date.');return}
  if(dry){log('Would change:',plans.map(x=>x.key).join(', '));return}
  const id=Date.now()+'-'+randomUUID();
  const dir=path.join(p.state,'backups',id);
  guard(dir);
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const staged=[],items=[];
  let safeToClean=false;
  try{
    for(const plan of plans){
      const {key,before,source,edits,after}=plan;
      log('  ['+(items.length+1)+'/'+plans.length+'] 正在准备并校验 '+labels[key]+' 的文件…');
      const target=p.targets[key];
      guard(target);
      if(hashTree(target)!==before)fail('Concurrent change: '+target);
      if(before!==null){
        const backup=path.join(dir,key);
        fs.cpSync(target,backup,{recursive:true,errorOnExist:true,force:false});
        if(hashTree(backup)!==before)fail('Incomplete backup for '+key);
      }
      // Prepare beside the target, including when the backup folder is on another drive.
      const parent=path.dirname(target);
      fs.mkdirSync(parent,{recursive:true});
      const stage=fs.mkdtempSync(path.join(parent,'.frontend-studio-stage-'));
      const next=path.join(stage,'new'),old=path.join(stage,'old');
      staged.push({stage,target,next,old,before,after});
      if(source){
        fs.cpSync(source,next,{recursive:true,errorOnExist:true,force:false});
        for(const [rel,content] of edits??[])fs.writeFileSync(path.join(next,rel),content);
      }
      if(hashTree(next)!==after)fail('Incomplete copy for '+key);
      items.push({key,target,before,after,mode:plan.mode});
    }
    for(const swap of staged){
      guard(swap.target);
      if(hashTree(swap.target)!==swap.before)fail('Concurrent change: '+swap.target);
      if(swap.before!==null){fs.renameSync(swap.target,swap.old);swap.moved=true}
      if(swap.after!==null){fs.renameSync(swap.next,swap.target);swap.placed=true}
      if(hashTree(swap.target)!==swap.after)fail('Installation verification failed.');
    }
    const completed={id,items,version};
    atomic(path.join(dir,'changes.json'),JSON.stringify(completed,null,2));
    atomic(p.history,JSON.stringify(remember?[...entries,completed]:entries,null,2));
    safeToClean=true;
    log('Changed:',items.map(x=>x.key).join(', '));
    log('Backup:',dir);
  }catch(error){
    for(const swap of staged.reverse()){
      if(swap.placed)fs.renameSync(swap.target,swap.next);
      if(swap.moved)fs.renameSync(swap.old,swap.target);
    }
    safeToClean=true;
    throw error;
  }finally{
    if(safeToClean)for(const {stage,target} of staged){
      guard(stage);
      if(path.dirname(stage)===path.dirname(target)&&path.basename(stage).startsWith('.frontend-studio-stage-'))
        fs.rmSync(stage,{recursive:true,force:true,maxRetries:3});
    }
  }
}
function install(p,entries,selected,opts){
  const plans=[];
  for(const key of selected){
    const target=p.targets[key];
    guard(target);
    const current=hashTree(target);
    const recorded=last(entries,key);
    if(command!=='install'&&!recorded)fail('No managed '+labels[key]+' installation in this scope. Run install first.');
    if(command!=='install'&&!current)fail('Missing '+labels[key]+' installation. Run install to recreate it.');
    if(recorded&&current&&current!==recorded.after)fail('Local changes to '+target+'. Preserve or reconcile them before updating.');
    if(current){
      const md=path.join(target,'SKILL.md');
      if(!exists(md)||!/^name:\s*frontend-studio\s*$/m.test(text(md)))fail('Unrecognized skill at '+target);
      const v=installedVersion(target);
      if(!v||!/^\d+\.\d+\.\d+$/.test(v)||v.localeCompare(version,'en',{numeric:true})>0)
        fail('Unknown version or downgrade at '+target);
      if(command==='config'&&v!==version)fail('Update this copy before changing its invocation mode.');
      if(!recorded&&v===version&&current!==hashTree(bundle,variant(key,appliedMode(target,key))))
        fail('Same-version changes at '+target+'. Inspect before replacing.');
    }
    const mode=opts.mode??recorded?.mode??(current?appliedMode(target,key):'auto');
    if(!Object.hasOwn(modes,mode))fail('Invalid saved invocation mode.');
    const edits=variant(key,mode);
    const fresh=hashTree(bundle,edits);
    if(current===fresh&&recorded)continue;
    plans.push({key,before:current,source:bundle,edits,after:fresh,mode});
  }
  const createPrefs=p.scope==='user'&&command==='install'&&!exists(personal);
  if(createPrefs)guard(personal);
  transact(p,plans,entries,true,opts['dry-run']);
  if(createPrefs&&!opts['dry-run']&&!exists(personal)){
    fs.mkdirSync(base,{recursive:true,mode:0o700});
    fs.writeFileSync(personal,text(path.join(bundle,'assets/templates/preferences.example.json')),{flag:'wx',mode:0o600});
    log('Preferences:',personal);
  }
}
function restore(p,entries,selected,dry){
  const allChanges=command==='uninstall';
  const changes=allChanges?entries:entries.slice(-1);
  const plans=new Map();
  for(const entry of changes.slice().reverse()){
    for(const item of entry.items){
      if(allChanges&&!selected.includes(item.key))continue;
      const target=p.targets[item.key];
      guard(target);
      const prior=plans.get(item.key);
      const current=prior?prior.after:hashTree(target);
      if(current!==item.after)fail('Restore would overwrite a later edit to '+target+'. Review the backups first.');
      plans.set(item.key,{key:item.key,before:prior?prior.before:current,after:item.before,source:backupSource(p,entry,item)});
    }
  }
  const kept=allChanges?entries.map(e=>({...e,items:e.items.filter(i=>!selected.includes(i.key))})).filter(e=>e.items.length)
    :entries.slice(0,-1);
  transact(p,[...plans.values()],kept,false,dry);
}
function doctor(p,entries,selected){
  let ok=true;
  log('Frontend Studio '+version+' / Node '+process.versions.node);
  for(const key of selected){
    const dir=p.targets[key];
    guard(dir);
    const v=installedVersion(dir);
    const mode=last(entries,key)?.mode??appliedMode(dir,key);
    const matches=!!v&&Object.hasOwn(modes,mode)&&hashTree(dir)===hashTree(bundle,variant(key,mode));
    log(labels[key],v||'missing',matches?'verified':'different',mode,dir);
    ok &&= matches;
  }
  const py=['python','python3','py'].find(n=>spawnSync(n,['-B','-c','import sys;sys.exit(sys.version_info < (3,10))'],{timeout:6000,windowsHide:true}).status===0);
  const probe=[
    'from playwright.sync_api import sync_playwright',
    'with sync_playwright() as p:',
    '    b=p.chromium.launch(headless=True,timeout=8000)',
    '    print("ready",b.version)',
    '    b.close()'
  ].join('\n');
  const pw=py&&spawnSync(py,['-B','-c',probe],{encoding:'utf8',timeout:15000,windowsHide:true});
  const ready=pw?.status===0?pw.stdout.trim():'optional, launch unavailable';
  log('Python 3.10+:',py||'optional, missing','/ Playwright and Chromium:',ready);
  let preferred=defaultManager;
  if(exists(personal)){
    try {
      const prefs=JSON.parse(text(personal));
      validatePreferences(prefs);
      preferred=prefs.packageManager??defaultManager;
      log('Preferences:',personal);
    }
    catch (err){log('Invalid preferences:',err instanceof SyntaxError?'malformed JSON':err.message);ok=false}
  }
  log('New web projects:',preferred,'/ Existing projects: follow their package manager');
  if(!ok)process.exitCode=1;
}

let rl,iterator;
const cancel=Symbol('cancel');
async function ask(prompt){
  if(!rl){
    rl=createInterface({input:process.stdin,output:process.stdout,terminal:!!process.stdin.isTTY&&!!process.stdout.isTTY});
    rl.on('SIGINT',()=>rl.close());
    iterator=rl[Symbol.asyncIterator]();
  }
  process.stdout.write(prompt);
  const {value,done}=await iterator.next();
  if(done)throw cancel;
  const answer=value.trim();
  if(/^(q|quit|0)$/i.test(answer))throw cancel;
  return answer;
}
async function choose(title,choices,initial=0){
  log('\n'+title);
  choices.forEach((item,i)=>log('  '+(i+1)+'. '+item[1]+(initial===i?'  (默认)':'')));
  for(;;){
    const answer=await ask('请输入序号或直接回车 > ');
    if(!answer)return choices[initial][0];
    const pick=choices.find(([key],i)=>answer===String(i+1)||answer===key);
    if(pick)return pick[0];
    log('请从列表中选择，输入 q 取消。');
  }
}
async function confirm(action,yesByDefault=false){
  for(;;){
    const value=await ask('确认'+action+'？'+(yesByDefault?' [Y/n] ':' [y/N] '));
    if(!value&&yesByDefault||/^(y|yes|是)$/i.test(value))return;
    if(!value||/^(n|no|否)$/i.test(value))throw cancel;
    log('请输入 y 或 n。');
  }
}
function clientChoices(keys){
  const list=keys.map(key=>[key==='claude'?'claude-code':key,labels[key]]);
  if(keys.length===2)list.push(['both','Codex + Claude Code']);
  return list;
}
function setPreference(raw,dry){
  guard(personal);
  const cut=raw.indexOf('=');
  if(cut<1)fail('Use --set=key=value');
  const key=raw.slice(0,cut),value=raw.slice(cut+1);
  const defaults=JSON.parse(text(path.join(bundle,'assets/templates/preferences.example.json')));
  if(!Object.hasOwn(defaults,key))fail('Unknown preference: '+key);
  const prefs=exists(personal)?JSON.parse(text(personal)):defaults;
  validatePreferences(prefs);
  prefs[key]=typeof defaults[key]==='string'?value:JSON.parse(value);
  validatePreferences(prefs);
  if(!dry)atomic(personal,JSON.stringify(prefs,null,2)+'\n');
  log(dry?'Would set':'Set',key,JSON.stringify(prefs[key]),personal);
}
async function run(){
  if(['help','--help','-h'].includes(command)||flags.includes('--help'))return log(help);
  if(['--version','-v','version'].includes(command))return log(version);
  if(command==='inspect'){process.exitCode=runInspection(flags);return}
  const opts=options(),dry=!!opts['dry-run'];
  const wizard=!opts.yes&&!dry;
  if(command==='config'&&opts.set)return setPreference(opts.set,dry);
  if(command==='config'&&!opts.mode&&!opts.scope&&!opts.agent&&wizard){
    const action=await choose('选择设置',[['mode','更改调用方式'],['prefs','修改个人偏好']]);
    if(action==='prefs'){
      const sample=JSON.parse(text(path.join(bundle,'assets/templates/preferences.example.json')));
      const key=await choose('选择偏好项',Object.keys(sample).map(k=>[k,k]));
      const value=await ask('输入新值（默认示例 '+JSON.stringify(sample[key])+'） > ');
      if(!value)throw cancel;
      await confirm('保存到 '+personal);
      return setPreference(key+'='+value,false);
    }
  }
  const scopeChoices=[['user','当前用户  '+home],['project','当前项目  '+projectRoot()]];
  if(command==='install'){
    log('\nFrontend Studio '+version+'  ·  安装');
    if(wizard){
      log('输入序号选择，输入 q 取消。');
      opts.agent??=await choose('选择安装目标',clientChoices(all));
      opts.scope??=await choose('选择安装范围',scopeChoices);
      opts.mode??=await choose('选择调用方式',Object.entries(modes));
    }
    opts.scope??='user';
    opts.agent??='codex';
  }
  if(command==='uninstall'&&wizard&&!opts.scope)opts.scope=await choose('选择卸载范围',scopeChoices);
  const project=profile('project');
  const preferProject=!opts.scope&&project.root!==home&&exists(project.history)&&loadHistory(project).length>0;
  const p=profile(opts.scope??(preferProject?'project':'user'));
  const entries=loadHistory(p);
  const managed=all.filter(k=>last(entries,k));
  if(command==='uninstall'&&wizard&&!opts.agent&&managed.length)
    opts.agent=await choose('选择卸载目标',clientChoices(managed));
  const selected=selection(opts.agent,managed);
  if(command==='config'&&!opts.mode&&wizard&&selected.length){
    if(!opts.agent&&selected.length>1){
      opts.agent=await choose('选择调整目标',clientChoices(selected));
      selected.splice(0,selected.length,...selection(opts.agent,selected));
    }
    opts.mode=await choose('选择调用方式',Object.entries(modes));
  }
  if(command==='config'&&!opts.mode&&dry)fail('Use --mode=auto or --mode=manual.');
  if(command==='restore'||command==='uninstall'){
    if(!entries.length||!selected.length)return log('No managed changes.');
    if(selected.some(k=>!managed.includes(k)))fail('This target is not managed here.');
  }else if(!selected.length){
    if(command==='doctor')return doctor(p,entries,all);
    fail('No managed installation in this scope. Run install first.');
  }
  log('\n范围  '+scopeLabels[p.scope]+'  '+p.root);
  for(const key of selected){
    const mode=opts.mode??last(entries,key)?.mode??'auto';
    log('  '+labels[key]+'  ·  '+modes[mode]+'  '+p.targets[key]);
  }
  if(command==='doctor')return doctor(p,entries,selected);
  if(command==='restore')return restore(p,entries,selected,dry);
  log('仅管理 Frontend Studio，保留 AGENTS.md 和其他技能的设置。');
  if(command==='uninstall'){
    if(wizard)await confirm('撤销所选目标的安装');
    return restore(p,entries,selected,dry);
  }
  if(command==='install'&&wizard)await confirm('安装',true);
  if(command==='config'&&rl)await confirm('修改调用方式',true);
  install(p,entries,selected,opts);
  if(!dry&&['install','update'].includes(command))
    log('Frontend Studio '+version+' · '+(command==='install'?'安装完成，请打开新会话。':'更新检查完成。'));
}
try{await run()}
catch(error){
  if(error===cancel){log('\n已取消，未更改技能或配置。');process.exitCode=0}
  else{console.error(error.message);process.exitCode=1}
}finally{rl?.close()}
