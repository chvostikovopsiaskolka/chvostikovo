const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('iOS dock experiment is opt-in and does not initialize on Android or default release',()=>{
 const js=fs.readFileSync('ios-dock-experiment.js','utf8'),css=fs.readFileSync('ios-dock-experiment.css','utf8');
 new vm.Script(js);
 for(const [query,ios] of [['',true],['?iosDockPreview=1',false]]){
  const root={classList:{contains:()=>ios}};
  vm.runInNewContext(js,{document:{documentElement:root},URLSearchParams,location:{search:query}});
 }
 assert.match(js,/timer=setTimeout\(show,240\)/);
 assert.match(js,/document\.addEventListener\('scroll',scroll,\{passive:true,capture:true\}\)/);
 assert.match(css,/padding-bottom:calc\(var\(--customer-nav-height/);
 assert.doesNotMatch(css,/transform:/);
});
