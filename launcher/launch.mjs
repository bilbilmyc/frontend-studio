#!/usr/bin/env node
// A cached npm launcher checks the stable GitHub release unless offline mode is explicit.
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {latest,repository} from './release.mjs';
import {archive,cachedRelease} from './cache.mjs';
export {selectRelease,latest,download} from './release.mjs';

const exec=promisify(execFile);
const usage=[
  'npx frontend-studio install (alias: init) [--agent=codex|claude-code|both] [--scope=user|project] [--mode=auto|manual] [--yes] [--dry-run]',
  'npx frontend-studio update|doctor [--scope=user|project] [--agent=codex|claude-code|both]',
  'npx frontend-studio config [--scope=user|project] [--agent=codex|claude-code|both] [--mode=auto|manual] | --set=key=value',
  'npx frontend-studio inspect <directory> [--new] [--manager=pnpm|npm|yarn|bun]',
  'npx frontend-studio uninstall [--agent=codex|claude-code|both] [--scope=user|project] [--yes] [--dry-run]',
  'npx frontend-studio restore [--scope=user|project] [--dry-run]',
  '添加 --offline 仅使用上次校验的缓存，例如 npx --offline frontend-studio install --offline',
  'https://github.com/'+repository
].join('\n');

function npmPath(){
  const bin=process.env.npm_execpath;
  const candidates=[
    bin && path.join(path.dirname(bin),'npm-cli.js'),
    path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),
    path.join(path.dirname(process.execPath),'../lib/node_modules/npm/bin/npm-cli.js')
  ];
  const cli=candidates.find(file=>file&&fs.existsSync(file));
  if(!cli)throw Error('未找到 npm，请安装带 npm 的 Node.js 20+，再用 npx 运行。');
  return cli;
}
async function unpack(npm,dir,name,report){
  const start=Date.now();
  const pulse=setInterval(()=>report('  正在解包 · 已等待 '+Math.round((Date.now()-start)/1000)+' 秒'),4000);
  try{
    // Keep installation isolated from the caller's workspace, dependencies and lifecycle scripts.
    await exec(process.execPath,[npm,'install','--loglevel=error','--offline','--ignore-scripts','--no-save',
      '--no-fund','--no-audit','--no-package-lock','--workspaces=false','--prefix',dir,'./'+name],
      {cwd:dir,windowsHide:true,timeout:120000});
  }catch(error){
    const code=error.killed?'超时':/\bcode ([A-Z0-9_]+)\b/.exec(error.stderr)?.[1]||error.code;
    throw Error('npm 离线解包失败（'+code+'），请检查临时目录和 npm 缓存的空间与写入权限。');
  }finally{clearInterval(pulse)}
}
export async function runPackage(release,data,args,report=()=>{},npm=npmPath()){
  const parent=fs.realpathSync(os.tmpdir());
  const dir=fs.mkdtempSync(path.join(parent,'frontend-studio-launch-'));
  try{
    fs.writeFileSync(path.join(dir,release.name),data,{flag:'wx'});
    await unpack(npm,dir,release.name,report);
    const root=path.join(dir,'node_modules','frontend-studio');
    const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
    const installed=fs.readFileSync(path.join(root,'skills/frontend-studio/VERSION'),'utf8').trim();
    if(pkg.name!=='frontend-studio'||pkg.version!==release.version||installed!==release.version)
      throw Error('解包后的版本与发行版不一致，已停止执行。');
    const wizard=['install','init'].includes(args[0])&&!args.includes('--yes')&&!args.includes('--dry-run');
    report('[5/5] '+(wizard?'启动安装向导':'执行 '+args[0])+' · v'+release.version);
    const result=spawnSync(process.execPath,[path.join(root,'cli','studio.mjs'),...args],
      {cwd:process.cwd(),stdio:'inherit',windowsHide:true,shell:false});
    if(result.error)throw result.error;
    if(result.status===null)throw Error('安装器意外退出（'+(result.signal||'未知原因')+'），请重新运行。');
    if(result.status!==0)report('Frontend Studio · '+args[0]+' 未完成（退出码 '+result.status+'），请检查上方提示。');
    return result.status;
  }finally{
    if(path.dirname(dir)===parent&&path.basename(dir).startsWith('frontend-studio-launch-')&&fs.realpathSync(dir)===dir)
      fs.rmSync(dir,{recursive:true,force:true,maxRetries:3,retryDelay:150});
  }
}
export async function main(args){
  const [command='help']=args;
  if(['help','-h','--help'].includes(command)){console.log(usage);return 0}
  if(!['install','init','update','config','doctor','inspect','restore','uninstall','--version','-v','version'].includes(command)){
    console.error(usage);return 2;
  }
  const versionOnly=['--version','-v','version'].includes(command);
  const quiet=versionOnly||command==='inspect';
  const report=quiet?()=>{}:line=>console.error(line);
  const offline=args.includes('--offline')||process.env.npm_config_offline==='true';
  if(Number(process.versions.node.split('.')[0])<20)throw Error('需要 Node.js 20+，当前版本为 '+process.version);
  const npm=versionOnly?null:npmPath();
  report('[1/5] Frontend Studio · Node.js '+process.version+' · npm 已就绪');
  report('[2/5] '+(offline?'离线模式 · 跳过联网检查':'正在检查 GitHub 最新正式版'));
  let release;
  try{release=offline?cachedRelease():await latest({report})}
  catch(error){
    if(!offline&&!quiet)report('若已缓存安装包，可在 npx 后和命令末尾分别加上 --offline 使用上次校验的版本。');
    throw error;
  }
  if(versionOnly){console.log(release.version);return 0}
  if(release.version.localeCompare('1.3.0','en',{numeric:true})<0)
    throw Error('This launcher requires Frontend Studio 1.3.0 or newer. Check the latest GitHub release.');
  report('  '+(offline?'上次校验的缓存':'最新正式版')+' v'+release.version);
  const persist=!args.includes('--dry-run')&&['install','init','update'].includes(command);
  const data=await archive(release,{offline,persist,report});
  report('[4/5] SHA-256 校验通过 · 正在使用 npm 离线解包');
  return runPackage(release,data,args.filter(arg=>arg!=='--offline'),report,npm);
}
if(process.argv[1]&&fs.realpathSync(process.argv[1])===fileURLToPath(import.meta.url)){
  try{process.exitCode=await main(process.argv.slice(2))}
  catch(err){
    const hint=['ENOSPC','EROFS','EPERM','EACCES'].includes(err.code)?'，请检查磁盘空间和目录写入权限。':'';
    console.error('Frontend Studio · '+err.message+hint);
    process.exitCode=1;
  }
}
