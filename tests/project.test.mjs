import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {inspectProject} from '../skills/frontend-studio/scripts/inspect_project.mjs';

function fixture(t){
  const parent=fs.realpathSync(os.tmpdir());
  const root=fs.mkdtempSync(path.join(parent,'studio-route-'));
  t.after(()=>{
    assert.equal(path.dirname(fs.realpathSync(root)),parent);
    assert.ok(path.basename(root).startsWith('studio-route-'));
    fs.rmSync(root,{recursive:true,force:true});
  });
  const dir=(rel='')=>path.join(root,rel);
  const mkdir=rel=>fs.mkdirSync(dir(rel),{recursive:true});
  function put(rel,data=''){
    mkdir(path.dirname(rel));
    fs.writeFileSync(dir(rel),typeof data==='string'?data:JSON.stringify(data));
  }
  mkdir('.git');
  function snapshot(){
    return fs.readdirSync(root,{recursive:true}).map(p=>[p,fs.statSync(dir(p)).isFile()?fs.readFileSync(dir(p)):null]);
  }
  function run(rel,opts={}){
    const before=snapshot();
    const result=inspectProject(dir(rel),opts);
    assert.deepEqual(snapshot(),before);
    return result;
  }
  return {dir,put,mkdir,run};
}
test('confirmed new package, custom preference, explicit choice and single-file mode',t=>{
  const {run,mkdir,put}=fixture(t);
  assert.equal(run('new app',{isNew:true}).manager,'pnpm');
  mkdir('新项目');put('新项目/README.md','brief');
  assert.equal(run('新项目',{isNew:true,preferred:'bun'}).manager,'bun');
  assert.equal(run('新项目',{isNew:true,preferred:'bun',requested:'npm'}).manager,'npm');
  assert.equal(run('新项目',{standalone:true}).status,'standalone');
  assert.equal(run('新项目',{standalone:true}).manager,null);
  put('新项目/index.html','existing html');
  assert.equal(run('新项目',{isNew:true}).status,'review');
});
test('existing managers override personal defaults including both Bun lock formats',t=>{
  const {run,put,mkdir}=fixture(t);
  for(const [file,manager] of Object.entries({
    'yarn.lock':'yarn','package-lock.json':'npm','npm-shrinkwrap.json':'npm',
    'bun.lock':'bun','bun.lockb':'bun','pnpm-lock.yaml':'pnpm','pnpm-workspace.yaml':'pnpm'
  })){
    put(file+' dir/'+file);
    put(file+' dir/package.json',{private:true,scripts:{postinstall:'exit 123'}});
    mkdir(file+' dir/src/ui');
    const result=run(file+' dir/src/ui',{preferred:'bun'});
    assert.equal(result.status,'existing');
    assert.equal(result.manager,manager);
  }
});
test('declared tool wins over preferences, explicit migration is never implicit',t=>{
  const {run,put}=fixture(t);
  put('package.json',{packageManager:'yarn@4.5.0+sha224.abc'});
  assert.equal(run('',{preferred:'npm'}).manager,'yarn');
  assert.equal(run('',{isNew:true}).manager,'yarn');
  assert.equal(run('',{requested:'pnpm'}).status,'review');
  put('package.json',{devEngines:{packageManager:{name:'npm',version:'^11'}}});
  assert.equal(run('').manager,'npm');
  put('package.json',{packageManager:'npm@11',devEngines:{packageManager:[{name:'npm'},{name:'pnpm'}]}});
  assert.equal(run('').manager,'npm');
  put('package.json',{packageManager:'other@1'});
  assert.equal(run('').status,'review');
  put('package.json',{packageManager:'npm@11.4.0',devEngines:{packageManager:{name:'npm',version:'10.3.0'}}});
  assert.equal(run('').status,'review');
  put('package.json',{devEngines:{packageManager:{name:'npm',version:'10.3.0'}}});
  assert.equal(run('').version,'10.3.0');
});
test('ambiguous, malformed and missing project evidence do not pick a tool',t=>{
  const {run,put}=fixture(t);
  put('package.json',{scripts:{build:'vite build'}});
  assert.equal(run('',{isNew:true}).status,'review');
  put('package.json','{"broken":');
  put('yarn.lock');
  assert.equal(run('').status,'review');
  put('package.json',{packageManager:'pnpm@12.6.0'});
  assert.equal(run('').manager,null);
  put('pnpm-lock.yaml');
  assert.equal(run('').status,'review');
  put('package.json',{});
  assert.equal(run('').status,'review');
});
test('existing and new workspace members inherit the owner, nested repositories stay separate',t=>{
  const {run,dir,put,mkdir}=fixture(t);
  put('package.json',{workspaces:['apps/*'],packageManager:'npm@11.0.0'});
  put('package-lock.json');
  put('apps/web/package.json',{name:'web'});
  mkdir('apps/web/src');
  const child=run('apps/web/src');
  assert.equal(child.manager,'npm');assert.equal(child.root,dir());
  assert.equal(run('apps/new',{isNew:true}).manager,'npm');
  assert.equal(run('experiments/new',{isNew:true}).manager,'pnpm');
  put('apps/web/bun.lock');
  assert.equal(run('apps/web').status,'review');
  put('apps/web/.git','gitdir: ignored');
  assert.equal(run('apps/web').manager,'bun');
});
test('pnpm workspace, nested independent package and isolated project root',t=>{
  const {run,dir,put}=fixture(t);
  put('package.json',{name:'root'});
  put('pnpm-workspace.yaml',"packages:\n  - 'packages/*'\n");
  put('pnpm-lock.yaml');
  put('packages/sub/package.json',{name:'sub'});
  assert.equal(run('packages/sub').root,dir());
  assert.equal(run('packages/sub').manager,'pnpm');
  put('packages/sub/package-lock.json');
  assert.equal(run('packages/sub').status,'review');
  put('separate/.git','gitdir: ../.git/modules/separate');
  put('separate/package-lock.json');
  assert.equal(run('separate').manager,'npm');
});
test('CLI and installed helper use preferences, return actionable exit statuses and leave no files',t=>{
  const {put,dir}=fixture(t);
  const env={...process.env,FRONTEND_STUDIO_HOME:dir('profile')};
  const cli=(entry,...args)=>spawnSync(process.execPath,[entry,...args],{env,encoding:'utf8',windowsHide:true});
  const helper='skills/frontend-studio/scripts/inspect_project.mjs';
  const app='cli/studio.mjs';
  put('profile/.frontend-studio/preferences.json',{packageManager:'bun'});
  const report=cli(helper,dir('new path'),'--new');
  assert.equal(report.status,0,report.stderr);
  assert.equal(JSON.parse(report.stdout).manager,'bun');
  assert.ok(!fs.existsSync(dir('new path')));
  const cliResult=cli(app,'inspect',dir('new path'),'--new','--manager=yarn');
  assert.equal(cliResult.status,0,cliResult.stderr);
  assert.equal(JSON.parse(cliResult.stdout).manager,'yarn');
  put('profile/.frontend-studio/preferences.json',{packageManager:'npm && exit 2'});
  assert.equal(JSON.parse(cli(helper,dir('new'),'--new').stdout).manager,'pnpm');
  put('web/package.json',{});
  assert.equal(cli(app,'inspect',dir('web')).status,2);
  assert.equal(cli(helper,dir('web'),'--manager=bad').status,1);
  assert.equal(cli(helper,dir('web'),'--new','--standalone').status,1);
});


test('different package manager versions inside a workspace require review',t=>{
  const {run,put}=fixture(t);
  put('package.json',{packageManager:'pnpm@12.6.0+sha512.abcdef'});
  put('pnpm-workspace.yaml',"packages:\n  - 'apps/*'\n");
  put('apps/web/package.json',{packageManager:'pnpm@12.6.0'});
  const same=run('apps/web');
  assert.equal(same.status,'existing');
  assert.equal(same.version,'12.6.0');
  put('apps/web/package.json',{packageManager:'pnpm@10.20.0'});
  const report=run('apps/web');
  assert.equal(report.status,'review');
  assert.deepEqual(report.evidence.filter(item=>item.version).map(item=>item.version),['10.20.0','12.6.0']);
});
test('unlisted and excluded directories do not quietly inherit a workspace manager',t=>{
  const {run,put,mkdir}=fixture(t);
  put('package.json',{packageManager:'pnpm@12.6.0'});
  put('pnpm-workspace.yaml',"packages:\n  - 'apps/*'\n  # keep this independent\n  - '!apps/spare'\n");
  mkdir('apps/main/src');mkdir('apps/spare');mkdir('outside');
  assert.equal(run('apps/main/src').manager,'pnpm');
  assert.equal(run('outside').status,'review');
  assert.equal(run('apps/spare').status,'review');
  put('pnpm-workspace.yaml','packages: ["apps/{a,b}"]');
  assert.equal(run('apps/main/src').status,'review');
});
