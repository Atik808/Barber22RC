const settings={"masters":["Алихан","Данияр","Тимур"],"price":[5000,3000,3000,7500,4000],"minutes":[60,30,30,90,45],"ownerDays":[1,2,3,4,5,6,0]};
import {randomUUID} from 'node:crypto';
export async function handle(req,store,key){
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply({},405)
try{
const {op,date,m,s,start,name,token,id,mask,version,phone}=await req.json()
const day=n=>new Date(Date.now()+18000000+n*86400000).toISOString().slice(0,10)
if(typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date)||date<day(0)||date>day(30)||new Date(date).toISOString().slice(0,10)!==date||![0,1,2].includes(m))return reply({},400)
const admin=key&&key.length>=16&&token===key
if(!['list','book'].includes(op)&&!admin)return reply({},403)
const path=date+'-'+m, conflict=(error='Время занято. Обновите расписание.')=>reply({error},409)
for(let n=0;n<8;n++){
const old=await store.getWithMetadata(path,{type:'json',consistency:'strong'})
const data=old?.data,rows=Array.isArray(data)?data:data?.rows||[]
let hours=data?.mask??(m===0&&settings.ownerDays.includes(new Date(date).getUTCDay())?'1':'0').repeat(22)
const blocked=x=>[...x].flatMap((v,i)=>v==='0'?[{start:600+i*30,end:630+i*30}]:[])
const overlap=(a,b)=>a.start<b.end&&b.start<a.end
if(op==='list')return reply([...blocked(hours),...rows.map(({start,end})=>({start,end}))])
if(op==='admin')return reply({mask:hours,rows,version:old?.etag||''})
let result={ok:true},next=rows
if(op==='shift'){
if(typeof mask!=='string'||!/^[01]{22}$/.test(mask))return reply({},400)
if(version!==(old?.etag||''))return conflict('Расписание изменилось. Обновите и повторите.')
if(rows.some(a=>blocked(mask).some(b=>overlap(a,b))))return conflict('На это время уже есть запись. Сначала перенесите или отмените её.')
hours=mask
}else if(op==='remove'){
if(version!==old?.etag)return conflict('Запись изменилась. Обновите расписание перед отменой.');next=rows.filter(x=>x.id!==id);if(next.length===rows.length)return conflict('Запись уже удалена.')
}else{
if(!['move','book','manual'].includes(op)||![0,1,2,3,4].includes(s)||!Number.isInteger(start)||start%30||start<600||typeof name!=='string'||!name.trim()||name.length>50)return reply({},400)
const end=start+settings.minutes[s]
if(end>1260||Date.parse(date+'T00:00:00+05:00')+start*60000<=Date.now()+900000)return conflict('Выберите более позднее время в пределах смены.')
if(op==='move'){
if(!rows.some(x=>x.id===id)||version!==old?.etag)return conflict('Запись изменилась. Обновите расписание.')
next=rows.filter(x=>x.id!==id)
}
const digits=typeof phone==='string'?phone.replace(/[ ()+\-]/g,''):''
const contact=digits?'+'+digits.replace(/^8/,'7'):''
if((op==='book'||phone)&&!/^\+7[67]\d{9}$/.test(contact))return reply({error:'Укажите номер Казахстана'},400)
if(op==='book'&&next.some(x=>x.phone===contact))return reply({error:'Повторная запись'},422)
if([...next,...blocked(hours)].some(x=>overlap(x,{start,end})))return conflict()
result={price:settings.price[s],id:op==='move'?id:randomUUID(),start,end,s,name:name.trim(),phone:contact}
next=[...next,result].sort((a,b)=>a.start-b.start)
}
if(old&&!old.etag)throw Error()
const written=await store.setJSON(path,{rows:next,mask:hours},old?{onlyIfMatch:old.etag}:{onlyIfNew:true})
if(written.modified)return reply(op==='book'?{id:result.id}:result)
}
return conflict()
}catch{return reply({},503)}
}
