import {createHash} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';

export const repository='bilbilmyc/frontend-studio';
const endpoint='https://api.github.com/repos/'+repository+'/releases/latest';
const maxBytes=64*1024*1024;
const attempts=3;
const noop=()=>{};

export function selectRelease(release){
  const tag=release?.tag_name;
  if(typeof tag!=='string'||!/^v\d{1,10}\.\d{1,10}\.\d{1,10}$/.test(tag)||release.draft!==false||release.prerelease!==false)
    throw Error('GitHub 未返回正式版，请检查 '+repository+' 的 Releases。');
  const version=tag.slice(1);
  const name='frontend-studio-'+version+'.tgz';
  const url='https://github.com/'+repository+'/releases/download/'+tag+'/'+name;
  const assets=Array.isArray(release.assets)?release.assets.filter(a=>a?.name===name):[];
  if(assets.length!==1||assets[0].browser_download_url!==url)
    throw Error(tag+' 发行包缺失或来源异常，请待 GitHub 发布完成后重试。');
  const {digest,size}=assets[0];
  if(typeof digest!=='string'||!/^sha256:[a-f0-9]{64}$/.test(digest)||!Number.isSafeInteger(size)||size<1||size>maxBytes)
    throw Error(tag+' 发行包大小或 SHA-256 信息异常，已停止。');
  return {version,name,url,size,digest};
}
export function verified(release,data){
  return data.length===release.size&&'sha256:'+createHash('sha256').update(data).digest('hex')===release.digest;
}
export const mb=bytes=>(bytes/1e6).toFixed(2)+' MB';

function httpFailure(response){
  const status=response.status;
  const header=response.headers.get('retry-after');
  const delay=header==null?0:/^\d+$/.test(header)?Number(header)*1000:Math.max(0,Date.parse(header)-Date.now())||0;
  const limited=status===429||status===403&&response.headers.get('x-ratelimit-remaining')==='0';
  const retryable=(status===408||status===429||status>=500)&&delay<=10000;
  const hint=limited?'GitHub 请求已限流，请稍后重试。':
    status===404?'请确认 GitHub 正式版及附件已发布。':
    status===403?'GitHub 拒绝访问，请检查网络权限或稍后重试。':'';
  return Object.assign(Error('GitHub HTTP '+status),{retryable,delay,hint});
}

function networkFailure(error,signal){
  if(signal.aborted)return Object.assign(Error('等待网络数据超时'),{retryable:true});
  if(error.retryable!==undefined)return error;
  const code=error.cause?.code??error.code;
  if(/CERT|TLS|SSL|SELF_SIGNED/.test(code))
    return Object.assign(Error('TLS 证书验证失败'),{hint:'请检查系统时间和代理证书。'});
  const known=/^(E[A-Z_]+|UND_ERR_[A-Z_]+)$/.test(code);
  const reason=code==='ENOTFOUND'||code==='EAI_AGAIN'?'DNS 解析失败':
    /TIMEOUT|ETIMEDOUT/.test(code)?'连接超时':'连接失败或中断';
  return Object.assign(Error(reason+(known?' ('+code+')':'')),{retryable:true});
}

// A response is only successful once its body is fully read. Each retry gets fresh timers and buffers.
async function request(release,options={}){
  const {report=noop,wait=sleep,idleMs=release?25000:20000,totalMs=release?180000:20000,heartbeatMs=4000}=options;
  const stage=release?'下载安装包':'获取最新版本';
  const hosts=release?'github.com 和 release-assets.githubusercontent.com':'api.github.com';
  const url=release?.url??endpoint;
  for(let attempt=1;attempt<=attempts;attempt++){
    const controller=new AbortController();
    const abort=()=>controller.abort();
    let receivedAt=Date.now(),lastReport=receivedAt,bytes=0,previous=0;
    const total=setTimeout(abort,totalMs);
    const idle=setTimeout(abort,idleMs);
    const pulse=setInterval(()=>{
      report(stage+' · 等待数据 '+Math.round((Date.now()-receivedAt)/1000)+' 秒'+(bytes?' · 已收到 '+mb(bytes):''));
    },heartbeatMs);
    let failure;
    try{
      const res=await fetch(url,{
        headers:{accept:release?'application/octet-stream':'application/vnd.github+json',
          'user-agent':'frontend-studio-launcher','cache-control':'no-cache'},
        signal:controller.signal
      });
      if(!res.ok)throw httpFailure(res);
      if(!release){
        try{return await res.json()}
        catch(error){
          if(error instanceof SyntaxError)throw Object.assign(Error('GitHub 未返回有效 JSON'),{retryable:false});
          throw error;
        }
      }
      const chunks=[];
      for await(const chunk of res.body){
        receivedAt=Date.now();
        idle.refresh();
        pulse.refresh();
        bytes+=chunk.byteLength;
        if(bytes>release.size)throw Object.assign(Error('下载大小超出预期 (size)，已拒绝该文件'),{retryable:false});
        chunks.push(chunk);
        const percent=Math.floor(bytes*100/release.size);
        if(bytes===release.size||receivedAt-lastReport>=1000||Math.floor(percent/25)>Math.floor(previous/25)){
          report('  '+mb(bytes)+' / '+mb(release.size)+'  '+percent+'%');
          lastReport=receivedAt;
          previous=percent;
        }
      }
      if(bytes<release.size)throw Object.assign(Error('下载中断，仅收到 '+bytes+' / '+release.size+' 字节'),{retryable:true});
      return Buffer.concat(chunks,bytes);
    }catch(error){
      failure=networkFailure(error,controller.signal);
    }finally{
      clearTimeout(idle);clearTimeout(total);clearInterval(pulse);
      controller.abort();
    }
    if(!failure.retryable||attempt===attempts){
      const hint=failure.hint||'请检查 '+hosts+' 的访问权限和代理设置后重试。';
      throw Error(stage+'失败（第 '+attempt+' 次） · '+failure.message+'。'+hint);
    }
    const delay=Math.max(attempt*1000,failure.delay||0);
    report(stage+' · '+failure.message+'，'+Math.ceil(delay/1000)+' 秒后重试（第 '+(attempt+1)+'/'+attempts+' 次）');
    await wait(delay);
  }
}

export async function latest(options){
  return selectRelease(await request(null,options));
}
export async function download(release,options){
  const data=await request(release,options);
  if(!verified(release,data))
    throw Error('SHA-256 校验失败 (verification failed)，未缓存或执行该安装包。请检查网络后重新下载。');
  return data;
}
