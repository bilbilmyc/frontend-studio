#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {defaultManager, managers, runInspection} from '../skills/frontend-studio/scripts/inspect_project.mjs';

const name='frontend-studio';
const bundle=fileURLToPath(new URL('../skills/frontend-studio/',import.meta.url));
const text=file=>fs.readFileSync(file,'utf8');
const version=text(path.join(bundle,'VERSION')).trim();
const [command='help',...flags]=process.argv.slice(2);
const isolated=process.env.FRONTEND_STUDIO_HOME;
const home=path.resolve(isolated || os.homedir());
const codex=path.resolve(!isolated && process.env.CODEX_HOME || path.join(home,'.codex'));
const claude=path.resolve(!isolated && process.env.CLAUDE_CONFIG_DIR || path.join(home,'.claude'));
const shared=path.join(home,'.agents','skills');
const state=path.join(home,'.frontend-studio');
const history=path.join(state,'history.json');
const personal=path.join(state,'preferences.json');
const targets={
  codex:path.join(shared,name),
  claude:path.join(claude,'skills',name),
  rules:path.join(codex,'AGENTS.md'),
  overrides:path.join(codex,'AGENTS.override.md'),
  design:path.join(shared,'frontend-design','agents','openai.yaml'),
  engineering:path.join(shared,'frontend-ui-engineering','agents','openai.yaml')
};
const exists=p=>!!fs.lstatSync(p,{throwIfNoEntry:false});
const marker='<!-- frontend-studio:begin -->';
const endMarker='<!-- frontend-studio:end -->';
const others=['design','engineering'];
const agent=flags.find(f=>f.startsWith('--agent='))?.slice(8) || 'both';
const selected=agent==='both'?['codex','claude']:[agent==='claude-code'?'claude':'codex'];
const tell=(...a)=>console.log(...a);
const fail=message=>{throw new Error(message)};
function guard(p){
  const absolute=path.resolve(p);
  for(let x=absolute;path.dirname(x)!==x;x=path.dirname(x)){
    if(fs.lstatSync(x,{throwIfNoEntry:false})?.isSymbolicLink())
      fail('Link or junction at '+x+'. Keep it unchanged. For shared skill links, use --configure-only.');
  }
}
function hashTree(p){
  if(!exists(p))return null;
  const hash=createHash('sha256');
  function walk(file,rel){
    const stat=fs.lstatSync(file);
    if(stat.isSymbolicLink())fail('Refusing nested link: '+file);
    if(stat.isDirectory()){
      for(const child of fs.readdirSync(file).sort())walk(path.join(file,child),rel+'/'+child);
    }else if(stat.isFile()){
      hash.update(JSON.stringify(rel)).update(createHash('sha256').update(fs.readFileSync(file)).digest());
    }else fail('Unsupported entry: '+file);
  }
  walk(p,'');
  return hash.digest('hex');
}
function activeRules(){
  return exists(targets.overrides)&&text(targets.overrides).trim()?'overrides':'rules';
}
function hasRule(src){
  return /默认使用\s*[\x60$]*frontend-studio\b/.test(src)&&others.every(k=>src.includes(path.basename(path.dirname(path.dirname(targets[k])))));
}
function rules(src){
  const nl=src.includes('\r\n')?'\r\n':'\n';
  const block=[marker,text(path.join(bundle,'assets/templates/codex-defaults.md')).trim(),endMarker].join('\n').replace(/\n/g,nl);
  if(src.includes(marker)||src.includes(endMarker)){
    if(src.split(marker).length!==2 || src.split(endMarker).length!==2 || src.indexOf(endMarker)<src.indexOf(marker))
      fail('Conflicting managed markers in Codex instructions');
    return src.slice(0,src.indexOf(marker))+block+src.slice(src.indexOf(endMarker)+endMarker.length);
  }
  if(hasRule(src))return src;
  return src+(src?nl+nl:'')+block+nl;
}
function manual(src){
  const nl=src.includes('\r\n')?'\r\n':'\n';
  const lines=src.split(/\r?\n/);
  const indexes=lines.flatMap((s,i)=>/^policy\s*:/.test(s)?[i]:[]);
  if(indexes.length>1)fail('Duplicate policy keys. Resolve them first.');
  if(!indexes.length){
    if(lines.some(l=>/^(?:\.\.\.|["']policy["']\s*:|\{)/.test(l)))fail('Unsupported YAML layout. No changes.');
    return src+(src&&!src.endsWith('\n')?nl:'')+'policy:'+nl+'  allow_implicit_invocation: false'+nl;
  }
  const i=indexes[0];
  if(!/^policy\s*:\s*(#.*)?$/.test(lines[i]))fail('Unsupported inline YAML policy. No changes.');
  let idx=-1,indent='';
  for(let j=i+1;j<lines.length;j++){
    if(!lines[j].trim()||lines[j].trim().startsWith('#'))continue;
    if(!/^\s/.test(lines[j]))break;
    indent ||= lines[j].match(/^\s+/)[0];
    if(!lines[j].includes('allow_implicit_invocation'))continue;
    if(idx!==-1||!/^ +allow_implicit_invocation\s*:\s*(?:true|false)\s*(?:#.*)?$/.test(lines[j]))
      fail('Unsupported implicit-invocation policy. No changes.');
    idx=j;
  }
  if(idx===-1)lines.splice(i+1,0,(indent||'  ')+'allow_implicit_invocation: false');
  else lines[idx]=lines[idx].replace(/(:\s*)true/,'$1false');
  return lines.join(nl);
}
function configured(key){
  if(!exists(targets[key]))return false;
  const src=text(targets[key]);
  try{return manual(src)===src}catch{return false}
}
function loadHistory(){
  if(!exists(history))return [];
  const entries=JSON.parse(text(history));
  if(!Array.isArray(entries))fail('Invalid setup history');
  for(const entry of entries){
    if(!/^\d+-[a-f0-9-]{36}$/.test(entry.id)||!Array.isArray(entry.items))fail('Invalid setup transaction');
    for(const item of entry.items){
      if(!Object.hasOwn(targets,item.key)||targets[item.key]!==item.target)fail('Install location changed. Use the original profile to restore it.');
    }
  }
  return entries;
}
function atomic(file,bytes){
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  const tmp=file+'.'+randomUUID()+'.tmp';
  fs.writeFileSync(tmp,bytes,{flag:'wx',mode:0o600});
  fs.renameSync(tmp,file);
}
function previous(entry,k){
  const source=path.join(state,'backups',entry.id,k.key);
  guard(source);
  if(hashTree(source)!==k.before)fail('Backup verification failed for '+k.key);
  return k.before===null?null:source;
}
function transact(plans,prior,remember){
  const id=Date.now()+'-'+randomUUID();
  const dir=path.join(state,'backups',id);
  guard(dir);
  const items=[];
  if(!plans.length){tell('Already up to date.');return}
  if(flags.includes('--dry-run')){tell('Would change:',plans.map(p=>p.key).join(', '));return}
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  try{
    for(const plan of plans){
      const {key,source,content,before}=plan;
      const target=targets[key];
      guard(target);
      if(hashTree(target)!==before)fail('Concurrent change: '+target);
      const old=path.join(dir,key);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      if(before!==null)fs.renameSync(target,old);
      const item={key,target,before,after:null};
      items.push(item);
      if(content!==undefined)atomic(target,content);
      else if(source)fs.cpSync(source,target,{recursive:true,errorOnExist:true,force:false});
      item.after=hashTree(target);
      if(source&&item.after!==hashTree(source))fail('Incomplete copy for '+key);
    }
    const completed={id,items,version};
    atomic(path.join(dir,'changes.json'),JSON.stringify(completed,null,2));
    atomic(history,JSON.stringify(remember?[...prior,completed]:prior,null,2));
    tell('Changed:',items.map(x=>x.key).join(', '));
    tell('Backup:',dir);
  }catch(e){
    for(const item of items.reverse()){
      if(exists(item.target))fs.renameSync(item.target,path.join(dir,item.key+'-incomplete'));
      if(item.before!==null)fs.renameSync(path.join(dir,item.key),item.target);
    }
    throw e;
  }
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
    density:['adaptive','compact','comfortable'],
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
function install(){
  const entries=loadHistory(),plans=[];
  const fresh=hashTree(bundle);
  for(const key of selected){
    const target=targets[key];
    if(flags.includes('--configure-only')){
      if(!fs.existsSync(path.join(target,'SKILL.md')))fail('Install the skill first: '+target);
      continue;
    }
    guard(target);
    const current=hashTree(target);
    if(current===fresh)continue;
    if(!current&&command==='update')fail('Missing '+key+' install. Run init first.');
    if(current){
      const md=path.join(target,'SKILL.md');
      if(!exists(md)||!/^name:\s*frontend-studio\s*$/m.test(text(md)))fail('Unrecognized skill at '+target);
      const last=entries.flatMap(entry=>entry.items).filter(item=>item.key===key).at(-1);
      if(last&&current!==last.after)fail('Local changes to '+target+'. Preserve or reconcile them before updating.');
      const v=installedVersion(target);
      if(!v||!/^\d+\.\d+\.\d+$/.test(v)||v.localeCompare(version,'en',{numeric:true})>=0)
        fail('Same-version changes or downgrade at '+target+'. Inspect before replacing.');
    }
    plans.push({key,before:current,source:bundle});
  }
  if(selected.includes('codex')){
    guard(targets.overrides);
    for(const key of [activeRules(),...others]){
      const file=targets[key];
      if(others.includes(key)&&!fs.existsSync(path.resolve(file,'../../SKILL.md')))continue;
      guard(file);
      const before=hashTree(file);
      const src=before===null?'':text(file);
      const content=others.includes(key)?manual(src):rules(src);
      if(content!==src)plans.push({key,before,content});
    }
  }
  transact(plans,entries,true);
  if(!flags.includes('--dry-run')){
    if(!exists(personal))atomic(personal,text(path.join(bundle,'assets/templates/preferences.example.json')));
    tell('Preferences:',personal);
  }
}
function restore(all){
  const entries=loadHistory(),changes=all?entries:entries.slice(-1);
  if(!changes.length){tell('No managed changes.');return}
  const plans=new Map();
  for(const entry of changes.slice().reverse()){
    for(const item of entry.items){
      guard(item.target);
      const planned=plans.get(item.key);
      const current=planned?planned.next:hashTree(item.target);
      if(current!==item.after)fail('Restore would overwrite a later edit to '+item.target+'. Review the backups first.');
      plans.set(item.key,{key:item.key,before:planned?planned.before:current,next:item.before,source:previous(entry,item)});
    }
  }
  transact([...plans.values()],all?[]:entries.slice(0,-1),false);
}
function doctor(){
  let ok=true;
  tell('Frontend Studio '+version+' / Node '+process.versions.node);
  for(const k of selected){
    const dir=targets[k],v=installedVersion(dir);
    const matches=!!v&&hashTree(fs.realpathSync(dir))===hashTree(bundle);
    tell(k,v||'missing',matches?'verified':'different',dir);
    ok &&= matches;
  }
  if(selected.includes('codex')){
    const f=targets[activeRules()],on=exists(f)&&hasRule(text(f));
    tell('Codex defaults:',on?'configured':'missing');ok &&=on;
    for(const k of others){
      const installed=fs.existsSync(path.resolve(targets[k],'../../SKILL.md'));
      const manualOnly=installed&&configured(k);
      tell(k,!installed?'not installed':manualOnly?'explicit only':'check policy');
      if(installed&&!manualOnly)ok=false;
    }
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
  tell('Python 3.10+:',py||'optional, missing','/ Playwright and Chromium:',ready);
  let preferred=defaultManager;
  if(exists(personal)){
    try {
      const prefs=JSON.parse(text(personal));
      validatePreferences(prefs);
      preferred=prefs.packageManager??defaultManager;
      tell('Preferences:',personal);
    }
    catch (err){tell('Invalid preferences:',err instanceof SyntaxError?'malformed JSON':err.message);ok=false}
  }
  tell('New web projects:',preferred,'/ Existing projects: follow their package manager');
  if(!ok)process.exitCode=1;
}
try{
  if(selected.length>1&&path.resolve(targets.codex)===path.resolve(targets.claude))fail('Overlapping skill destinations. Select a single agent.');
  if(command==='inspect')process.exitCode=runInspection(flags);
  else if(!['codex','claude-code','both'].includes(agent)||flags.some(f=>!['--dry-run','--configure-only','--agent='+agent].includes(f)))fail('Invalid option. Run help.');
  else if(command==='doctor')doctor();
  else if(['init','update','uninstall','restore'].includes(command)){
    if(['uninstall','restore'].includes(command)&&flags.some(x=>x!=='--dry-run'))fail('Restore works on whole transactions. Only --dry-run is supported.');
    guard(history);
    guard(personal);
    if(command==='init'||command==='update')install();
    else restore(command==='uninstall');
  }else if(['-v','--version','version'].includes(command))tell(version);
  else{
    tell('frontend-studio init|update [--agent=both|codex|claude-code] [--configure-only] [--dry-run]');
    tell('frontend-studio doctor [--agent=both|codex|claude-code]');
    tell('frontend-studio inspect <directory> [--new] [--manager=pnpm|npm|yarn|bun] [--standalone]');
    tell('frontend-studio restore|uninstall [--dry-run]');
    if(!['-h','--help','help'].includes(command))process.exitCode=2;
  }
}catch(e){console.error(e.message);process.exitCode=1}
