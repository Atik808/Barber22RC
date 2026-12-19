const fs=require('fs'),cfg=JSON.parse(fs.readFileSync('settings.json','utf8').replace(/^\uFEFF/,''))
if(cfg.masters.length!==3||!cfg.masters.every(v=>/^[а-яёәғқңөұүһіa-z -]{1,26}$/i.test(v))||cfg.price.length!==5||!cfg.price.every(v=>Number.isInteger(v)&&v>0)||cfg.minutes.length!==5||!cfg.minutes.every(v=>Number.isInteger(v)&&v>=15&&v<=300&&v%15===0)||!cfg.ownerDays.every(v=>Number.isInteger(v)&&v>=0&&v<7))throw Error('Проверьте settings.json')
const settings={masters:cfg.masters,price:cfg.price,minutes:cfg.minutes,ownerDays:cfg.ownerDays}
for(let n of ['engine.mjs','public/index.html','public/admin.html'])fs.writeFileSync(n,fs.readFileSync(n,'utf8').replace(/const settings=.*?;/,()=> 'const settings='+JSON.stringify(settings)+';'))
