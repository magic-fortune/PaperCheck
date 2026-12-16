const {check, venues}=require('./checks.js');
try {
  const obj=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
  process.stdout.write(JSON.stringify(obj.venues?venues:check(obj.files,obj.opts)));
} catch(err) {
  console.error(err.message);
  process.exitCode=2;
}
