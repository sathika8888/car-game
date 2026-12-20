const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');
const html = read('index.html')
 .replace('<link rel="manifest" href="manifest.json">', '')
 .replace('<link rel="stylesheet" href="src/style.css">', () => '<style>'+read('src/style.css')+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g, (_,file) => '<script>'+read(file).replaceAll('</script','<\\/script')+'</script>')
 .replace("if('serviceWorker' in navigator","if(false && 'serviceWorker' in navigator")
 .replace('</body>', () => '<!-- '+read('vendor/THREE-LICENSE.txt')+' --></body>');
fs.writeFileSync('Race-Night-Offline.html',html);
