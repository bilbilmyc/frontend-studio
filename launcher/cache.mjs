import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {download,mb,selectRelease,verified} from './release.mjs';

function directory(){
  const dir=path.resolve(process.env.FRONTEND_STUDIO_HOME||os.homedir(),'.frontend-studio','cache');
  for(let p=dir;path.dirname(p)!==p;p=path.dirname(p)){
    const stat=fs.lstatSync(p,{throwIfNoEntry:false});
    if(stat&&!stat.isDirectory())throw Error('缓存路径包含链接或非目录');
  }
  return dir;
}
function read(name,limit){
  const file=path.join(directory(),name);
  const stat=fs.lstatSync(file,{throwIfNoEntry:false});
  if(!stat)return null;
  if(!stat.isFile())throw Error('缓存类型异常');
  if(stat.size>limit){
    if(name===index)return null;
    throw Error('缓存大小异常');
  }
  return fs.readFileSync(file);
}
function save(name,data){
  const dir=directory();
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const temp=path.join(dir,randomUUID()+'.tmp');
  const target=path.join(dir,name);
  const stat=fs.lstatSync(target,{throwIfNoEntry:false});
  if(stat&&!stat.isFile())throw Error('拒绝替换非普通文件');
  try{
    fs.writeFileSync(temp,data,{flag:'wx',mode:0o600});
    fs.renameSync(temp,target);
  }finally{fs.rmSync(temp,{force:true})}
}

const index='last-verified.json';
const miss='没有可用的已校验缓存，请联网后去掉 --offline 重试。';
export function cachedRelease(){
  try{return selectRelease(JSON.parse(read(index,4096)))}
  catch{throw Error(miss)}
}

export async function archive(release,{offline=false,persist=true,report=()=>{}}={}){
  let data;
  try{
    data=read(release.name,release.size);
    if(data&&!verified(release,data))throw Error('缓存校验失败');
  }catch{
    if(offline)throw Error('缓存不可读或 SHA-256 校验失败，未启动安装器。'+miss);
    report('缓存不可读或校验失败，将重新下载。');
    data=null;
  }
  const hit=!!data;
  if(hit)report('[3/5] 复用本地缓存 · '+release.name+' · '+mb(data.length));
  else{
    if(offline)throw Error(miss);
    report('[3/5] 下载安装包 · '+mb(release.size)+' · 最多 3 次尝试');
    data=await download(release,{report});
  }
  if(persist&&!offline){
    const {version,name,size,digest,url}=release;
    const metadata={tag_name:'v'+version,draft:false,prerelease:false,
      assets:[{name,size,digest,browser_download_url:url}]};
    try{
      if(!hit)save(name,data);
      const json=JSON.stringify(metadata);
      if(!hit||read(index,4096)?.toString()!==json)save(index,json);
    }catch(error){
      report('无法保存本地缓存（'+(error.code||'路径异常')+'），请检查空间或权限。继续使用已校验的安装包。');
    }
  }
  return data;
}
