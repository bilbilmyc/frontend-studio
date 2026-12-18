/** Read-only package manager selection. Never run a project command or load its code. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const managers=['pnpm','npm','yarn','bun'];
export const defaultManager='pnpm';
const locks=new Map([
  ['package-lock.json','npm'],['npm-shrinkwrap.json','npm'],['pnpm-lock.yaml','pnpm'],
  ['yarn.lock','yarn'],['bun.lock','bun'],['bun.lockb','bun']
]);
const read=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
const exists=file=>!!fs.lstatSync(file,{throwIfNoEntry:false});
const unique=list=>[...new Set(list)];
const unsupported='Check workspace membership in the root configuration.';
function parseManifest(file,issues){
  if(!exists(file))return null;
  try{
    const data=JSON.parse(read(file));
    if(data&&typeof data==='object'&&!Array.isArray(data))return data;
  }catch{/* Report an unusable manifest without echoing its contents. */}
  issues.push('Cannot read package.json as a JSON object.');
  return {};
}

// Recognize simple package patterns only. Complex YAML and globs require a manual check.
function workspacePatterns(file){
  const lines=read(file).split(/\r?\n/).map(l=>l.replace(/\s+#.*$/,'').trimEnd()).filter(l=>l&&!l.trimStart().startsWith('#'));
  const start=lines.findIndex(l=>/^packages\s*:/.test(l));
  if(start<0)return undefined;
  const inline=lines[start].slice(lines[start].indexOf(':')+1).trim();
  const items=[];
  if(inline){
    if(!/^\[.*\]$/.test(inline))return null;
    if(inline!=='[]')items.push(...inline.slice(1,-1).split(','));
  }else{
    for(const line of lines.slice(start+1)){
      if(/^[\w-]+\s*:/.test(line))break;
      if(!/^\s*-\s+/.test(line))return null;
      items.push(line.replace(/^\s*-\s+/,''));
    }
  }
  return items.map(s=>s.trim().replace(/^(['"])(.*)\1$/,'$2'));
}
function isMember(dir,subject,patterns){
  if(!Array.isArray(patterns))return null;
  const pieces=path.relative(dir,subject).split(path.sep);
  let match=false;
  for(let raw of patterns){
    if(typeof raw!=='string'||!/^!?[\p{L}\p{N}_./@*+-]+$/u.test(raw))return null;
    const excluded=raw.startsWith('!');
    raw=raw.replace(/^!/,'').replace(/^\.\//,'').replace(/\/+$/,'');
    if(!raw||raw==='.')continue;
    // Track reachable path segments. A matched directory includes its source tree.
    let positions=new Set([0]);
    for(const segment of raw.split('/')){
      if(segment==='**'){
        const first=positions.values().next().value;
        for(let i=first;i<=pieces.length;i++)positions.add(i);
      }else{
        if(segment.includes('*')&&segment!=='*')return null;
        positions=new Set([...positions].filter(i=>i<pieces.length&&(segment==='*'||pieces[i]===segment)).map(i=>i+1));
      }
    }
    if(positions.size){
      if(excluded)return false;
      match=true;
    }
  }
  return match;
}
function scan(dir){
  const issues=[],evidence=[],at=name=>path.join(dir,name);
  const pkg=parseManifest(at('package.json'),issues);
  const add=(source,manager,version)=>evidence.push({directory:dir,source,manager,version});
  let declared=null;
  if(pkg&&Object.hasOwn(pkg,'packageManager')){
    const value=pkg.packageManager;
    const pin=typeof value==='string'&&/^(pnpm|npm|bun|yarn)(?:@(\d+(?:\.\d+){0,2}(?:-[\w.-]+)?)(?:\+[\w.-]+)?)?$/.exec(value);
    if(pin){declared=pin[1];add('packageManager',declared,pin[2])}
    else issues.push('Unsupported packageManager declaration.');
  }
  const dev=pkg?.devEngines?.packageManager;
  if(dev!==undefined){
    const names=unique([dev].flat().map(v=>v?.name));
    if(!names.length||names.some(n=>!managers.includes(n)))issues.push('Check devEngines.packageManager.');
    else if(names.length===1){
      const constraints=[dev].flat().map(v=>v.version);
      // Only compare unambiguous exact pins. Leave range interpretation to the project.
      const exact=constraints.length===1&&typeof constraints[0]==='string'&&/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(constraints[0]);
      add('devEngines.packageManager',names[0],exact?constraints[0]:undefined);
    }
    else if(!declared||!names.includes(declared))issues.push('Multiple devEngines.packageManager choices.');
  }
  const found=[...locks.keys()].filter(f=>exists(at(f)));
  for(const f of found)add(f,locks.get(f));
  if(found.length>1)issues.push('Multiple lockfiles in one package root.');
  const yaml=at('pnpm-workspace.yaml');
  const pnpm=exists(yaml);
  if(pnpm)add('pnpm-workspace.yaml','pnpm');
  const declaredPatterns=pkg?.workspaces?.packages??pkg?.workspaces;
  const patterns=pnpm?workspacePatterns(yaml):declaredPatterns;
  if(pnpm&&patterns===undefined&&declaredPatterns!==undefined)
    return {dir,issues,evidence,workspace:true,patterns:null,project:true};
  const workspace=patterns!==undefined;
  return {dir,issues,evidence,workspace,patterns,project:pkg!==null||evidence.length>0};
}

export function inspectProject(directory,{isNew=false,standalone=false,preferred=defaultManager,requested}={}){
  if(requested!==undefined&&!managers.includes(requested))throw Error('Unknown manager.');
  if(standalone&&(isNew||requested))throw Error('Use --standalone by itself.');
  const target=path.resolve(directory);
  const result=(status,manager,root,source,evidence=[],issues=[])=>({status,manager,root,source,evidence,issues});
  if(standalone)return result('standalone',null,target,'single-file');
  const here=fs.statSync(target,{throwIfNoEntry:false});
  if(here&&!here.isDirectory())throw Error('Expected a directory.');
  if(!here&&!isNew)throw Error('Directory not found. For a confirmed new project use --new.');
  const chain=[];
  for(let dir=target;;dir=path.dirname(dir)){
    const current=scan(dir);
    if(current.project){
      if(dir===target||(!chain.length&&!isNew&&!current.workspace))chain.push(current);
      else if(current.workspace){
        const member=isMember(dir,target,current.patterns);
        if(member===null)current.issues.push(unsupported);
        if(member!==false)chain.push(current);
      }
    }
    if(exists(path.join(dir,'.git'))||path.dirname(dir)===dir)break;
  }
  if(!chain.length){
    const clean=!here||fs.readdirSync(target).every(n=>/^(?:\.git|\.gitignore|\.gitattributes|readme(?:\.\w+)?|license(?:\.\w+)?)$/i.test(n));
    if(!isNew||!clean)return result('review',null,target,'unknown',[],['Confirm this is a new project or inspect the existing build and CI.']);
    const choice=managers.includes(preferred)?preferred:defaultManager;
    return result('new',requested??choice,target,requested?'explicit':choice===defaultManager?'default':'preference');
  }
  const root=chain.at(-1).dir;
  const evidence=chain.flatMap(row=>row.evidence);
  const issues=chain.flatMap(row=>row.issues);
  const choices=unique(evidence.map(e=>e.manager));
  const versions=unique(evidence.map(e=>e.version).filter(Boolean));
  if(versions.length>1)issues.push('Conflicting package manager versions.');
  if(choices.length===0)issues.push('No manager established. Read the project instructions, CI and history.');
  if(choices.length>1)issues.push('Project evidence points to different package managers.');
  if(requested&&choices.length&&!choices.includes(requested))issues.push('Requested tool differs from the existing project. Clarify migration scope.');
  if(chain.length>1&&chain.slice(0,-1).some(c=>c.evidence.some(e=>locks.has(e.source))))
    issues.push('Nested lockfile inside a workspace. Confirm the install boundary.');
  if(issues.length)return result('review',null,root,'project',evidence,unique(issues));
  return {...result('existing',choices[0],root,'project',evidence),version:versions[0]??null};
}

export function runInspection(args){
  const usage='inspect <directory> [--new] [--manager=pnpm|npm|yarn|bun] | <directory> --standalone';
  if(args[0]==='--help'){console.log(usage);return 0}
  const [dir,...flags]=args;
  if(!dir||dir.startsWith('--')||flags.some(v=>!['--new','--standalone'].includes(v)&&!v.startsWith('--manager='))||
     flags.filter(v=>v.startsWith('--manager=')).length>1)throw Error(usage);
  const opts={isNew:flags.includes('--new'),standalone:flags.includes('--standalone'),
    requested:flags.find(v=>v.startsWith('--manager='))?.slice(10)};
  if(opts.isNew&&!opts.requested){
    const home=process.env.FRONTEND_STUDIO_HOME||os.homedir();
    const file=path.join(home,'.frontend-studio','preferences.json');
    try{opts.preferred=JSON.parse(read(file))?.packageManager}catch{/* Missing or invalid preferences use the built-in default. */}
  }
  const result=inspectProject(dir,opts);
  console.log(JSON.stringify(result,null,2));
  return result.status==='review'?2:0;
}
if(process.argv[1]&&fs.realpathSync(process.argv[1])===fileURLToPath(import.meta.url)){
  try{process.exitCode=runInspection(process.argv.slice(2))}
  catch(error){console.error(error.message);process.exitCode=1}
}
