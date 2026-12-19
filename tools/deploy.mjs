// Entrypoints for verify.yml. No user-supplied version or branch is interpolated into a shell.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {compare,increase} from './version.mjs';
import {digest,finalize,integrity,missingAssets,name,npmReady,packageName,prepare,registry,releaseFiles,repo,site,verifyFiles} from './release.mjs';

const env=process.env;
const command=process.argv[2];
const probe=env.GITHUB_EVENT_NAME==='workflow_dispatch'&&env.REHEARSE==='true';
assert.equal(env.GITHUB_ACTIONS,'true');
assert.equal(env.GITHUB_REPOSITORY,repo);
assert.equal(env.GITHUB_REF,'refs/heads/main');
assert.ok(['push','workflow_dispatch'].includes(env.GITHUB_EVENT_NAME));
assert.equal(env.GITHUB_WORKFLOW_REF,repo+'/.github/workflows/verify.yml@refs/heads/main');
assert.match(env.GITHUB_SHA,/^[0-9a-f]{40}$/);
const read=file=>fs.readFileSync('dist/'+file);
const meta=JSON.parse(read('release-manifest.json'));
const source=JSON.parse(fs.readFileSync('package.json'));
assert.ok(source.private && source.name===name);
assert.equal(meta.version,probe?increase(source.version,'patch'):source.version);
verifyFiles('dist',meta,env.GITHUB_SHA);
const version=meta.version;
const tag='v'+version;
const npmArchive='dist/npm/'+packageName(version);
const slug='/repos/'+repo;
const gh='https://api.github.com'+slug;
const auth=env.GH_TOKEN?{Authorization:'Bearer '+env.GH_TOKEN}:{};
const log=message=>{
  console.log(message);
  if(env.GITHUB_STEP_SUMMARY)fs.appendFileSync(env.GITHUB_STEP_SUMMARY,message+'\n\n');
};
const pause=10000;

async function request(url,options={},optional=false){
  const response=await fetch(url,{signal:AbortSignal.timeout(60000),...options});
  if(optional&&response.status===404)return null;
  assert.ok(response.ok,`${options.method||'GET'} ${url} returned HTTP ${response.status}`);
  return response;
}

async function github(endpoint,method='GET',body,optional=false){
  const response=await request(gh+endpoint,{
    method,redirect:'error',headers:{...auth,'Content-Type':'application/json','Accept':'application/vnd.github+json'},
    body:body?JSON.stringify(body):undefined
  },optional);
  return response?.json();
}

async function npmInfo(){
  const response=await request(registry+name+'?release='+Date.now(),{headers:{'Cache-Control':'no-cache'}});
  const value=await response.json();
  assert.equal(value.name,name);
  return value;
}

const api={
  npm:npmInfo,
  latest:()=>github('/releases/latest'),
  tag:value=>github('/git/ref/tags/'+value,'GET',undefined,true),
  release:id=>github('/releases/'+id),
  async find(value){
    // Drafts are only visible to the job holding contents:write.
    for(let page=1;;page++){
      const entries=await github('/releases?per_page=100&page='+page);
      const match=entries.find(item=>item.tag_name===value);
      if(match)return match;
      if(entries.length<100)return;
    }
  },
  create:payload=>github('/releases','POST',payload),
  async upload(id,file,data){
    assert.ok(Number.isSafeInteger(id)&&releaseFiles(version).includes(file));
    const url='https://uploads.github.com'+slug+'/releases/'+id+'/assets?name='+encodeURIComponent(file);
    const response=await request(url,{
      method:'POST',redirect:'error',headers:{...auth,'Content-Type':'application/octet-stream'},body:data
    });
    assert.equal((await response.json()).digest,'sha256:'+meta.assets[file]);
  },
  publish:id=>github('/releases/'+id,'PATCH',{draft:false,prerelease:false,make_latest:'true'})
};

async function waitFor(label,fn,attempts=48){
  for(let i=1;i<=attempts;i++){
    try{
      if(await fn())return;
    }catch(error){
      if(error.code==='ERR_ASSERTION'&&!/HTTP (404|429|5\d\d)/.test(error.message))throw error;
      console.log(label, error.message);
    }
    if(i<attempts){
      console.log('Waiting for '+label+' ('+i+'/'+attempts+')');
      await sleep(pause);
    }
  }
  throw Error('Timed out waiting for '+label+'. Re-run this workflow on the original commit.');
}

async function publishNpm(){
  assert.ok(env.ACTIONS_ID_TOKEN_REQUEST_URL&&env.ACTIONS_ID_TOKEN_REQUEST_TOKEN,'Missing id-token: write');
  assert.ok(!env.NODE_AUTH_TOKEN&&!env.NPM_TOKEN,'This job must use trusted publishing');
  const info=await api.npm();
  const ready=npmReady(meta,info);
  if(!probe&&ready){
    log('npm '+version+' already verified. Skipping the upload.');
    return;
  }
  if(probe||!info.versions[version]){
    // The CLI exchanges the GitHub job identity even during --dry-run. Do not log its verbose output.
    const args=[env.NPM_CLI,'publish',npmArchive,'--registry='+registry,'--ignore-scripts','--provenance',
      '--access=public','--tag=latest','--color=false'];
    if(probe)args.push('--dry-run','--loglevel=verbose');
    const result=spawnSync(process.execPath,args,{encoding:'utf8',timeout:120000});
    const output=(result.stdout||'')+(result.stderr||'');
    if(result.status!==0)throw Error('npm publish failed: '+(output.match(/npm (?:error|ERR!) code [A-Z0-9_]+/)?.[0]||result.error?.code||result.status));
    if(probe){
      assert.ok(/oidc Successfully retrieved and set token/i.test(output),'npm did not confirm the OIDC exchange. Check the trusted publisher.');
      assert.ok(output.includes('dry-run'),'npm did not confirm dry-run mode');
      log('npm verified the GitHub Actions OIDC identity. Dry run only for '+tag+'.');
      return;
    }
  }
  // A successful publish may still be processing. Do not issue a second PUT.
  await waitFor('npm latest '+version,async()=>npmReady(meta,await api.npm()));
  log('Verified npm latest '+version+' and the launcher SHA-512.');
}

async function checkPublic(){
  const latest=await api.latest();
  assert.equal(latest.tag_name,tag);
  missingAssets(meta,latest);
  assert.equal((await api.tag(tag)).object.sha,meta.sha);
  for(const file of releaseFiles(version)){
    const response=await request('https://github.com/'+repo+'/releases/download/'+tag+'/'+file);
    assert.equal(digest(Buffer.from(await response.arrayBuffer())),meta.assets[file],file);
  }
  assert.ok(npmReady(meta,await npmInfo()));
  const npmFile=await request(registry+name+'/-/'+packageName(version));
  assert.equal(integrity(Buffer.from(await npmFile.arrayBuffer())),meta.launcher);
  await waitFor('GitHub Pages '+tag,async()=>{
    const response=await request(site,{headers:{'Cache-Control':'no-cache'}});
    return digest(Buffer.from(await response.arrayBuffer()))===meta.pages['index.html'];
  },72);
  for(const [file,expected] of Object.entries(meta.pages)){
    if(file==='index.html')continue;
    assert.match(file,/^images\/[\w.-]+$/);
    await waitFor(file,async()=>digest(Buffer.from(await (await request(site+file)).arrayBuffer()))===expected);
  }
  log('Public GitHub Release, npm and Pages match '+tag+' at '+meta.sha+'.');
}

switch(command){
  case 'prepare': {
    const mode=await prepare(meta,api,read,fs.readFileSync('CHANGELOG.md','utf8'),probe);
    fs.appendFileSync(env.GITHUB_OUTPUT,'mode='+mode+'\n');
    log('Frontend Studio '+tag+' · '+mode+' · '+meta.sha);
    break;
  }
  case 'npm':
    assert.ok(probe||['release','resume'].includes(env.RELEASE_MODE));
    await publishNpm();
    break;
  case 'github':
    assert.ok(!probe&&['release','resume'].includes(env.RELEASE_MODE));
    await finalize(meta,api);
    log('Verified GitHub latest '+tag+' and all release attachments.');
    break;
  case 'verify':
    assert.ok(!probe);
    await checkPublic();
    break;
  default:throw Error('Unknown deployment phase');
}
