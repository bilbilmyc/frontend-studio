import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {once} from 'node:events';
import {main,selectRelease,download,latest,runPackage} from '../launcher/launch.mjs';
import {archive,cachedRelease} from '../launcher/cache.mjs';

const data=Buffer.from('test bytes');
function sample(version='1.2.0'){
  const name='frontend-studio-'+version+'.tgz';
  return {
    tag_name:'v'+version,draft:false,prerelease:false,
    assets:[{
      name,size:data.length,digest:'sha256:'+createHash('sha256').update(data).digest('hex'),
      browser_download_url:'https://github.com/bilbilmyc/frontend-studio/releases/download/v'+version+'/'+name
    }]
  };
}
test('each invocation checks GitHub again with the same launcher',async t=>{
  const versions=['1.1.0','1.2.0','2.0.3'];
  const seen=[];
  t.mock.method(console,'log',v=>seen.push(v));
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.equal(url,'https://api.github.com/repos/bilbilmyc/frontend-studio/releases/latest');
    assert.equal(opts.headers['cache-control'],'no-cache');
    return Response.json(sample(versions[seen.length]));
  });
  for(const _ of versions)assert.equal(await main(['--version']),0);
  assert.deepEqual(seen,versions);
});
test('unexpected sources, unpublished versions and missing assets are refused',()=>{
  for(const override of [{draft:true},{prerelease:true},{tag_name:'latest'},{tag_name:'v2.0.0-rc.1'},{assets:[]}]){
    assert.throws(()=>selectRelease({...sample(),...override}));
  }
  for(const override of [{browser_download_url:'https://example.invalid/archive.tgz'},{digest:null},{size:-1},{size:1024**3}]){
    const info=sample();
    Object.assign(info.assets[0],override);
    assert.throws(()=>selectRelease(info));
  }
});
test('invalid metadata, failed downloads and tampered bytes stop before install',async t=>{
  t.mock.method(console,'error',()=>{});
  const stable=selectRelease(sample());
  t.mock.method(globalThis,'fetch',async()=>new Response(data));
  assert.deepEqual(await download(stable),data);
  await assert.rejects(download({...stable,size:1}),/size/);
  await assert.rejects(download({...stable,digest:'sha256:'+'0'.repeat(64)}),/verification/);
  globalThis.fetch.mock.mockImplementation(async()=>new Response('',{status:403}));
  await assert.rejects(main(['update']),/GitHub HTTP 403/);
});
test('mutating commands cannot fall back to the legacy global-rule installer',async t=>{
  t.mock.method(console,'error',()=>{});
  t.mock.method(globalThis,'fetch',async()=>Response.json(sample('1.2.0')));
  for(const cmd of ['install','init','update','config','uninstall','restore'])
    await assert.rejects(main([cmd]),/1\.3\.0 or newer/);
});

const current=selectRelease(sample('1.4.0'));
function trace(){
  const logs=[],waits=[];
  return {logs,waits,report:s=>logs.push(s),wait:async n=>waits.push(n)};
}

test('API timeouts and rate limits retry only when transient and respect Retry-After',async t=>{
  const events=trace();
  let n=0;
  t.mock.method(globalThis,'fetch',async()=>{
    n++;
    if(n===1)throw new TypeError('private URL',{cause:{code:'ETIMEDOUT'}});
    if(n===2)return new Response('',{status:429,headers:{'retry-after':'3'}});
    return Response.json(sample('1.4.0'));
  });
  assert.deepEqual(await latest(events),current);
  assert.deepEqual(events.waits,[1000,3000]);
  assert.doesNotMatch(events.logs.join(' '),/private/);
  for(const status of [401,403,404,429,503]){
    const log=trace();
    globalThis.fetch.mock.mockImplementation(async()=>new Response('',{status,headers:{'retry-after':'600'}}));
    await assert.rejects(latest(log),new RegExp('GitHub HTTP '+status));
    assert.deepEqual(log.waits,[]);
  }
  globalThis.fetch.mock.mockImplementation(async()=>new Response('<html>blocked</html>'));
  await assert.rejects(latest(events),/JSON/);
  globalThis.fetch.mock.mockImplementation(async()=>{throw new TypeError('error',{cause:{code:'CERT_HAS_EXPIRED'}})});
  await assert.rejects(latest(events),/证书/);
  assert.equal(events.waits.length,2);
});

test('real HTTP stream stalls, disconnects, then restarts cleanly from zero',async t=>{
  const events=trace();
  let calls=0;
  const server=http.createServer((req,res)=>{
    calls++;
    res.writeHead(200,{'content-length':data.length});
    res.write(data.subarray(0,3));
    if(calls===1)return; // Leave the body stalled until the idle deadline.
    if(calls===2){setTimeout(()=>res.destroy(),35);return}
    setTimeout(()=>res.end(data.subarray(3)),70);
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>{server.close();server.closeAllConnections()});
  const real=globalThis.fetch;
  t.mock.method(globalThis,'fetch',(_,options)=>real('http://127.0.0.1:'+server.address().port,options));
  const bytes=await download(current,{...events,idleMs:500,heartbeatMs:50,totalMs:4000});
  assert.deepEqual(bytes,data);
  assert.equal(calls,3);
  assert.deepEqual(events.waits,[1000,2000]);
  assert.match(events.logs.join('\n'),/等待数据.*已收到/);
  assert.match(events.logs.join('\n'),/超时.*2\/3/);
  assert.match(events.logs.join('\n'),/中断.*3\/3/);
  assert.match(events.logs.at(-1),/100%/);
});

test('permanent failures stop after three attempts, with stage, host and recovery advice',async t=>{
  const api=trace(),asset=trace();
  t.mock.method(globalThis,'fetch',async()=>new Response('',{status:503}));
  await assert.rejects(latest(api),/获取最新版本失败.*3.*HTTP 503.*api\.github\.com/);
  assert.deepEqual(api.waits,[1000,2000]);
  globalThis.fetch.mock.mockImplementation(async()=>new Response(data.subarray(1)));
  await assert.rejects(download(current,asset),/下载安装包失败.*3.*中断.*release-assets/);
  assert.deepEqual(asset.waits,[1000,2000]);
});

function isolate(t){
  const base=fs.realpathSync(os.tmpdir());
  const home=fs.mkdtempSync(path.join(base,'studio-cache-'));
  const old=process.env.FRONTEND_STUDIO_HOME;
  process.env.FRONTEND_STUDIO_HOME=home;
  t.after(()=>{
    if(old===undefined)delete process.env.FRONTEND_STUDIO_HOME;
    else process.env.FRONTEND_STUDIO_HOME=old;
    assert.equal(path.dirname(fs.realpathSync(home)),base);
    assert.ok(path.basename(home).startsWith('studio-cache-'));
    fs.rmSync(home,{recursive:true,force:true,maxRetries:3});
  });
  return path.join(home,'.frontend-studio','cache');
}
test('cold cache, warm cache, offline, corruption repair and version change',async t=>{
  const dir=isolate(t),file=path.join(dir,current.name);
  const events=trace();
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response(data));
  assert.throws(cachedRelease,/联网/);
  await assert.rejects(archive(current,{offline:true}),/联网/);
  assert.equal(fetch.mock.callCount(),0);
  await archive(current,{persist:false});
  assert.ok(!fs.existsSync(dir));
  await archive(current);
  assert.deepEqual(cachedRelease(),current);
  assert.deepEqual(await archive(current,events),data);
  assert.match(events.logs.at(-1),/复用/);
  assert.deepEqual(await archive(cachedRelease(),{offline:true}),data);
  assert.equal(fetch.mock.callCount(),2);
  fs.writeFileSync(file,Buffer.alloc(data.length));
  await assert.rejects(archive(current,{offline:true}),/校验失败/);
  assert.equal(fetch.mock.callCount(),2);
  assert.deepEqual(await archive(current,events),data);
  assert.match(events.logs.join(' '),/重新下载/);
  assert.deepEqual(fs.readFileSync(file),data);
  const next=selectRelease(sample('1.5.0'));
  await archive(next);
  assert.deepEqual(cachedRelease(),next);
  assert.equal(fetch.mock.callCount(),4);
  assert.ok(!fs.readdirSync(dir).some(name=>name.endsWith('.tmp')));
});
test('bad bytes are never cached and broken offline metadata cannot redirect or downgrade',async t=>{
  const dir=isolate(t);
  t.mock.method(console,'error',()=>{});
  t.mock.method(globalThis,'fetch',async()=>new Response(Buffer.alloc(data.length)));
  await assert.rejects(archive(current),/SHA-256/);
  assert.ok(!fs.existsSync(dir));
  fs.mkdirSync(dir,{recursive:true});
  const manifest=path.join(dir,'last-verified.json');
  const bad=sample('1.4.0');
  bad.assets[0].browser_download_url='https://example.invalid/package';
  fs.writeFileSync(manifest,JSON.stringify(bad));
  await assert.rejects(main(['install','--offline']),/联网/);
  fs.writeFileSync(manifest,JSON.stringify(sample('1.2.0')));
  await assert.rejects(main(['update','--offline']),/1\.3\.0 or newer/);
  assert.equal(globalThis.fetch.mock.callCount(),1);
});
test('a cache path blocked by a file is left alone and a verified download can still be used',async t=>{
  const dir=isolate(t),events=trace();
  fs.mkdirSync(path.dirname(dir));
  fs.writeFileSync(dir,'keep');
  t.mock.method(globalThis,'fetch',async()=>new Response(data));
  assert.deepEqual(await archive(current,events),data);
  assert.match(events.logs.at(-1),/无法保存/);
  assert.equal(fs.readFileSync(dir,'utf8'),'keep');
});
test('an npm unpack failure explains permissions and never starts the wizard',async t=>{
  const dir=isolate(t),events=trace();
  fs.mkdirSync(dir,{recursive:true});
  const npm=path.join(dir,'npm-cli.js');
  fs.writeFileSync(npm,"console.error('npm error code EACCES\\nprivate details');process.exitCode=1");
  await assert.rejects(runPackage(current,data,['install'],events.report,npm),error=>{
    assert.match(error.message,/解包失败.*EACCES.*权限/);
    assert.doesNotMatch(error.message,/private details/);
    return true;
  });
  assert.doesNotMatch(events.logs.join(' '),/启动安装向导/);
});
test('a new digest for the same name replaces stale bytes instead of trusting file length',async t=>{
  isolate(t);
  const replacement=Buffer.alloc(data.length,42);
  const updated={...current,digest:'sha256:'+createHash('sha256').update(replacement).digest('hex')};
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response(data));
  await archive(current);
  fetch.mock.mockImplementation(async()=>new Response(replacement));
  assert.deepEqual(await archive(updated),replacement);
  assert.deepEqual(cachedRelease(),updated);
  assert.deepEqual(await archive(cachedRelease(),{offline:true}),replacement);
  assert.equal(fetch.mock.callCount(),2);
});
