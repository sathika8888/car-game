const fs = require('node:fs');
const path = require('node:path');
const www = path.join(__dirname,'www');
fs.mkdirSync(www,{recursive:true});
fs.copyFileSync(path.join(__dirname,'../../Race-Night-Offline.html'),path.join(www,'index.html'));
