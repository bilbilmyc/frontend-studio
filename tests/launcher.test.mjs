import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {main,selectRelease,download} from '../launcher/launch.mjs';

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
  const stable=selectRelease(sample());
  t.mock.method(globalThis,'fetch',async()=>new Response(data));
  assert.deepEqual(await download(stable),data);
  await assert.rejects(download({...stable,size:1}),/size/);
  await assert.rejects(download({...stable,digest:'sha256:'+'0'.repeat(64)}),/verification/);
  globalThis.fetch.mock.mockImplementation(async()=>new Response('',{status:403}));
  await assert.rejects(main(['update']),/GitHub HTTP 403/);
});
test('mutating commands cannot fall back to the legacy global-rule installer',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json(sample('1.2.0')));
  for(const cmd of ['install','init','update','config','uninstall','restore'])
    await assert.rejects(main([cmd]),/1\.3\.0 or newer/);
});
