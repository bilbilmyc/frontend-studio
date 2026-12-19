#!/usr/bin/env node
// The npm package is just the entry point. A cached copy still checks the stable GitHub release.
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repository='bilbilmyc/frontend-studio';
const endpoint='https://api.github.com/repos/'+repository+'/releases/latest';
const maxBytes=64*1024*1024;
const usage=[
  'npx frontend-studio install (alias: init) [--agent=codex|claude-code|both] [--scope=user|project] [--mode=auto|manual] [--yes] [--dry-run]',
  'npx frontend-studio update|doctor [--scope=user|project] [--agent=codex|claude-code|both]',
  'npx frontend-studio config [--scope=user|project] [--agent=codex|claude-code|both] [--mode=auto|manual] | --set=key=value',
  'npx frontend-studio inspect <directory> [--new] [--manager=pnpm|npm|yarn|bun]',
  'npx frontend-studio uninstall [--agent=codex|claude-code|both] [--scope=user|project] [--yes] [--dry-run]',
  'npx frontend-studio restore [--scope=user|project] [--dry-run]',
  'https://github.com/'+repository
].join('\n');

export function selectRelease(release){
  const tag=release?.tag_name;
  if(typeof tag!=='string'||!/^v\d+\.\d+\.\d+$/.test(tag)||release.draft!==false||release.prerelease!==false)
    throw Error('Expected a stable release from '+repository);
  const version=tag.slice(1);
  const name='frontend-studio-'+version+'.tgz';
  const url='https://github.com/'+repository+'/releases/download/'+tag+'/'+name;
  const assets=release.assets?.filter(a=>a.name===name)??[];
  if(assets.length!==1||assets[0].browser_download_url!==url)
    throw Error('Missing or unexpected asset for '+tag+'. Retry after publication completes.');
  const {digest,size}=assets[0];
  if(!/^sha256:[a-f0-9]{64}$/.test(digest)||!Number.isSafeInteger(size)||size<1||size>maxBytes)
    throw Error('Invalid package metadata for '+tag);
  return {version,name,url,size,digest};
}
async function request(url,accept,timeout){
  const res=await fetch(url,{
    headers:{accept,'user-agent':'frontend-studio-launcher','cache-control':'no-cache'},
    signal:AbortSignal.timeout(timeout)
  });
  if(!res.ok)throw Error('GitHub HTTP '+res.status+'. Check connectivity or API limits and retry.');
  return res;
}
export async function latest(){
  const res=await request(endpoint,'application/vnd.github+json',20000);
  return selectRelease(await res.json());
}
export async function download(release){
  const res=await request(release.url,'application/octet-stream',90000);
  const chunks=[];
  let bytes=0;
  for await(const chunk of res.body){
    bytes+=chunk.byteLength;
    if(bytes>release.size)throw Error('Unexpected download size.');
    chunks.push(chunk);
  }
  const data=Buffer.concat(chunks);
  if(bytes!==release.size||'sha256:'+createHash('sha256').update(data).digest('hex')!==release.digest)
    throw Error('Download verification failed. No installer was started.');
  return data;
}

function node(args,cwd){
  const result=spawnSync(process.execPath,args,{cwd,stdio:'inherit',windowsHide:true,shell:false});
  if(result.error)throw result.error;
  return result.status??1;
}

function npmPath(){
  const exec=process.env.npm_execpath;
  const candidates=[
    exec && path.join(path.dirname(exec),'npm-cli.js'),
    path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),
    path.join(path.dirname(process.execPath),'../lib/node_modules/npm/bin/npm-cli.js')
  ];
  const cli=candidates.find(file=>file&&fs.existsSync(file));
  if(!cli)throw Error('Run this launcher with npx from Node.js 20+ and npm.');
  return cli;
}
export function runPackage(release,data,args){
  const npm=npmPath();
  const parent=fs.realpathSync(os.tmpdir());
  const dir=fs.mkdtempSync(path.join(parent,'frontend-studio-launch-'));
  try{
    fs.writeFileSync(path.join(dir,release.name),data,{flag:'wx'});
    // Never use the caller's workspace, dependencies or lifecycle scripts to unpack the archive.
    fs.writeFileSync(path.join(dir,'package.json'),'{"name":"studio-install-temp","private":true}');
    const code=node([npm,'install','--silent','--offline','--ignore-scripts','--no-save','--no-fund','--no-audit',
      '--no-package-lock','--workspaces=false','--prefix',dir,'./'+release.name],dir);
    if(code!==0)throw Error('Unable to unpack the verified release with npm.');
    const root=path.join(dir,'node_modules','frontend-studio');
    const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
    const installed=fs.readFileSync(path.join(root,'skills/frontend-studio/VERSION'),'utf8').trim();
    if(pkg.name!=='frontend-studio'||pkg.version!==release.version||installed!==release.version)
      throw Error('The installer version does not match the release.');
    return node([path.join(root,'cli','studio.mjs'),...args],process.cwd());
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
  const release=await latest();
  if(['--version','-v','version'].includes(command)){console.log(release.version);return 0}
  if(release.version.localeCompare('1.3.0','en',{numeric:true})<0)
    throw Error('This launcher requires Frontend Studio 1.3.0 or newer. Check the latest GitHub release.');
  if(command!=='inspect')console.error('Frontend Studio · latest stable v'+release.version);
  return runPackage(release,await download(release),args);
}
if(process.argv[1]&&fs.realpathSync(process.argv[1])===fileURLToPath(import.meta.url)){
  try{process.exitCode=await main(process.argv.slice(2))}
  catch(err){
    console.error('Frontend Studio:',err.message,err.cause?.code??'');
    process.exitCode=1;
  }
}
