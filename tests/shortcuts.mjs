/** Exercise npx with an isolated home, a warm npm cache, and the actual package tarball. */
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {pathToFileURL} from 'node:url';

const exec=promisify(execFile);
const root=fs.realpathSync(os.tmpdir());
const tmp=fs.mkdtempSync(path.join(root,'studio-short-'));
const home=path.join(tmp,'home'),cwd=path.join(tmp,'project with spaces');
const npm=process.env.npm_execpath;
const npx=path.join(path.dirname(npm),'npx-cli.js');
const env={...process.env};
for(const key of Object.keys(env))if(/^(npm_config_|NPM_TOKEN$|NODE_AUTH_TOKEN$)/i.test(key))delete env[key];
Object.assign(env,{
  HOME:home,USERPROFILE:home,FRONTEND_STUDIO_HOME:home,CODEX_HOME:path.join(home,'.codex'),
  CLAUDE_CONFIG_DIR:path.join(home,'.claude'),npm_config_userconfig:path.join(home,'.npmrc'),
  npm_config_cache:path.join(tmp,'cache'),CI:'true',NO_COLOR:'1',npm_config_fetch_retries:'1'
});
const isPublic=process.argv.includes('--public');
const previous=process.argv.includes('--previous')?path.resolve(process.argv[process.argv.indexOf('--previous')+1]):null;
const version=JSON.parse(fs.readFileSync('package.json')).version;
const options={env,cwd,timeout:120000,windowsHide:true};
let progress='';
const run=async (bin,...args)=>{
  try{
    const r=await exec(process.execPath,[bin,...args],options);
    progress=r.stderr;
    return r.stdout;
  }catch(e){throw Error((e.stdout||'')+'\n'+(e.stderr||e.message))}
};
const invoke=(...args)=>run(npx,'frontend-studio',...args);
let server;
function verify(want){
  for(const name of ['.agents','.claude']){
    const dest=path.join(home,name,'skills/frontend-studio');
    assert.equal(fs.readFileSync(path.join(dest,'VERSION'),'utf8').trim(),want);
    if(want===version){
      const local='skills/frontend-studio';
      for(const file of fs.readdirSync(local,{recursive:true})){
        const p=path.join(local,file);
        if(fs.statSync(p).isFile())assert.ok(fs.readFileSync(p).equals(fs.readFileSync(path.join(dest,file))),file);
      }
    }
  }
}
try{
  fs.mkdirSync(home);fs.mkdirSync(cwd);
  fs.writeFileSync(path.join(cwd,'package-lock.json'),'{}');
  if(!isPublic){
    const out=await run(npm,'pack',path.resolve('launcher'),'--pack-destination',tmp,'--silent');
    const tgz=fs.readFileSync(path.join(tmp,out.trim().split('\n').at(-1)));
    const manifest=JSON.parse(fs.readFileSync('launcher/package.json','utf8'));
    const integrity='sha512-'+createHash('sha512').update(tgz).digest('base64');
    server=http.createServer((req,res)=>{
      if(req.url==='/frontend-studio'){
        const pkg={...manifest,dist:{tarball:env.npm_config_registry+'launcher.tgz',integrity}};
        res.setHeader('Content-Type','application/json');
        res.end(JSON.stringify({name:pkg.name,'dist-tags':{latest:pkg.version},versions:{[pkg.version]:pkg}}));
      }else if(req.url==='/launcher.tgz'){
        res.setHeader('Content-Type','application/octet-stream');res.end(tgz);
      }else{res.statusCode=404;res.end('{}')}
    });
    server.listen(0,'127.0.0.1');await once(server,'listening');
    env.npm_config_registry='http://127.0.0.1:'+server.address().port+'/';
  }else env.npm_config_registry='https://registry.npmjs.org/';
  const instructions=path.join(home,'.codex','AGENTS.md');
  if(previous){
    const first=fs.readFileSync(previous);
    const old={
      'd83070de4322698d53c537e6801eb4e1cd480a752fb70707768ee13730c778bc':'1.2.0',
      '052980ff64aa27119e5702d9807e502edac98452a6d92055b7a85b35d5928ebd':'1.3.0'
    }[createHash('sha256').update(first).digest('hex')];
    assert.ok(old);
    const setup=old==='1.3.0'?['install','--yes','--agent=both']:['init'];
    await run(npx,'--yes','--package='+previous,'frontend-studio',...setup);
    verify(old);
    fs.mkdirSync(path.dirname(instructions),{recursive:true});
    fs.writeFileSync(instructions,'Keep edited rules byte for byte.\n');
  }
  if(!isPublic){
    // Stage the candidate GitHub asset locally while running the real launcher via npx.
    const hook=path.join(tmp,'release.mjs');
    const name='frontend-studio-'+version+'.tgz';
    const tar=path.resolve('dist',name);
    const bytes=fs.readFileSync(tar);
    const asset={name,size:bytes.length,digest:'sha256:'+createHash('sha256').update(bytes).digest('hex'),
      browser_download_url:'https://github.com/bilbilmyc/frontend-studio/releases/download/v'+version+'/'+name};
    const meta={tag_name:'v'+version,draft:false,prerelease:false,assets:[asset]};
    fs.writeFileSync(hook,[
      "import fs from 'node:fs';const fetch=globalThis.fetch;",
      "globalThis.fetch=(url,opts)=>{",
      "if(process.env.TEST_NO_GITHUB && String(url).includes('github.com'))throw Error('Unexpected network access');",
      "if(process.env.TEST_TRUNCATED && url==="+JSON.stringify(asset.browser_download_url)+")return Promise.resolve(new Response('short'));",
      "if(url==='https://api.github.com/repos/bilbilmyc/frontend-studio/releases/latest')return Promise.resolve(Response.json("+JSON.stringify(meta)+"));",
      "if(url==="+JSON.stringify(asset.browser_download_url)+")return Promise.resolve(new Response(fs.readFileSync("+JSON.stringify(tar)+")));",
      "return fetch(url,opts)};"
    ].join('\n'));
    env.NODE_OPTIONS='--import='+pathToFileURL(hook).href;
  }
  if(!previous){
    if(!isPublic){
      env.TEST_TRUNCATED='1';
      await assert.rejects(invoke('install','--yes'),err=>{
        assert.match(err.message,/2\/3[\s\S]*3\/3[\s\S]*下载安装包失败/);
        assert.doesNotMatch(err.message,/\[5\/5\]/);
        return true;
      });
      delete env.TEST_TRUNCATED;
      for(const item of ['.agents','.claude','.frontend-studio'])assert.ok(!fs.existsSync(path.join(home,item)));
    }
    await invoke('install','--yes','--agent=both','--scope=user','--mode=auto');verify(version);
    assert.match(progress,/\[1\/5\][\s\S]*\[2\/5\][\s\S]*\[3\/5\][\s\S]*100%[\s\S]*\[4\/5\].*SHA-256[\s\S]*\[5\/5\]/);
    assert.ok(!fs.existsSync(instructions));
  }
  const pref=path.join(home,'.frontend-studio','preferences.json');
  fs.writeFileSync(pref,'{"packageManager":"bun"}');
  const rules=()=>fs.existsSync(instructions)?fs.readFileSync(instructions):null;
  const original=rules();
  await invoke('update');verify(version);
  if(!previous)assert.match(progress,/复用本地缓存/);
  assert.equal(fs.readFileSync(pref,'utf8'),'{"packageManager":"bun"}');
  assert.deepEqual(rules(),original);
  env.TEST_NO_GITHUB='1';
  await run(npx,'--offline','frontend-studio','update','--offline');
  assert.match(progress,/离线模式[\s\S]*复用本地缓存/);
  delete env.TEST_NO_GITHUB;
  if(!isPublic){
    const cached=path.join(home,'.frontend-studio','cache','frontend-studio-'+version+'.tgz');
    const bytes=fs.readFileSync(cached);
    fs.writeFileSync(cached,Buffer.alloc(bytes.length));
    await assert.rejects(invoke('update','--offline'),/校验失败/);
    await invoke('update');
    assert.match(progress,/重新下载[\s\S]*100%/);
    assert.deepEqual(fs.readFileSync(cached),bytes);
  }
  assert.match(await invoke('init','--yes','--agent=both'),/up to date/);
  assert.deepEqual(rules(),original);
  assert.equal(JSON.parse(await invoke('inspect','.')).manager,'npm');
  assert.doesNotMatch(progress,/\[1\/5\]/);
  assert.equal((await invoke('--version')).trim(),version);
  assert.doesNotMatch(progress,/\[1\/5\]/);
  assert.match(await invoke('doctor'),/verified/);
  assert.deepEqual(fs.readdirSync(cwd),['package-lock.json']);
  await invoke('install','--scope=project','--mode=manual','--agent=claude-code','--yes');
  const dest=path.join(cwd,'.claude/skills/frontend-studio/SKILL.md');
  assert.match(fs.readFileSync(dest,'utf8'),/disable-model-invocation: true/);
  await invoke('update');
  assert.match(fs.readFileSync(dest,'utf8'),/disable-model-invocation: true/);
  await invoke('config','--mode=auto');
  assert.doesNotMatch(fs.readFileSync(dest,'utf8'),/disable-model-invocation: true/);
  await invoke('uninstall','--scope=project','--yes');
  assert.ok(!fs.existsSync(dest)&&!fs.existsSync(path.join(cwd,'AGENTS.md')));
  assert.deepEqual(rules(),original);
  verify(version);
  console.log(isPublic?'Public npm + GitHub':'Local candidate via npx','v'+version+': install, init, update, config, inspect, doctor, project uninstall OK');
}finally{
  server?.close();
  assert.equal(path.dirname(fs.realpathSync(tmp)),root);
  assert.ok(path.basename(tmp).startsWith('studio-short-'));
  fs.rmSync(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:200});
}
