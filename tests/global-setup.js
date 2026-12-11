// Runs once before any test: always test a fresh build of src/, never a stale dist/.
const { execFileSync } = require('child_process');
const path = require('path');
module.exports = () => { execFileSync(path.join(__dirname, '..', 'build.sh'), { stdio: 'inherit' }); };
