// 파일 내용으로 버전을 만들어 sw.js에 적는다. 사용법: node build.js
const fs=require('fs'),path=require('path'),crypto=require('crypto');process.chdir(__dirname);
const list=d=>fs.readdirSync(d).filter(f=>/\.(woff2|png)$/.test(f)).sort().map(f=>path.posix.join(d,f));
const files=['index.html','fonts.css','manifest.webmanifest','three.min.js','core.js','view.js','sound.js','net.js','notes.js','main.js',...list('fonts'),...list('icons')];
const h=crypto.createHash('sha256');for(const f of files)h.update(f).update(fs.readFileSync(f));
const v=h.digest('hex').slice(0,10),s=fs.readFileSync('sw.js','utf8').replace(/const VERSION=.*/,`const VERSION='${v}',FILES=${JSON.stringify(['./',...files.slice(1)])};`);
fs.writeFileSync('sw.js',s);console.log('version',v,files.length+'개 파일');
