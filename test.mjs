import assert from 'node:assert/strict'
import {handle} from './engine.mjs'
const key='1234567890123456',date=new Date(Date.now()+86400000*2).toISOString().slice(0,10)
let db={},i=0
const store={getWithMetadata:async k=>db[k],setJSON:async(k,data,opt)=>{await new Promise(r=>setTimeout(r,3));if(opt.onlyIfNew?!!db[k]:db[k]?.etag!==opt.onlyIfMatch)return {modified:false};db[k]={data,etag:String(++i)};return {modified:true}}}
const call=(op='book',args={})=>handle(new Request('https://example.org',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,date,m:1,phone:'+77000000000',name:'T',s:0,start:600,token:op==='book'?'':key,...args})}),store,key)
const check=async(op,args,expected=200)=>{let r=await call(op,args);assert.equal(r.status,expected,op);return r.json()}
await check('book',{},409);await check('book',{m:2},409);await check('book',{m:0})
const mask='111100'+'1'.repeat(16)
await check('shift',{mask,version:'',token:''},403)
await check('shift',{mask,version:''})
await check('book',{start:690},409)
let results=await Promise.all(Array.from({length:30},(_,i)=>call('book',{phone:String(77000000100+i)})));assert.equal(results.filter(x=>x.ok).length,1);assert.equal(results.filter(x=>x.status===409).length,29)
let {rows,version}=await check('admin',{}),id=rows[0].id
await check('shift',{version,mask:'0'.repeat(22)},409)
await check('move',{id,version,start:780})
await check('book',{phone:'87770000000'})
await check('remove',{id,version},409); await check('remove',{id,version:(await check('admin',{})).version});await check('manual',{start:780})
await check('shift',{version,mask},409)
await check('book',{phone:'abc',start:1020},400)
await check('book',{phone:'8 777 000 00 00',start:1020},422)
let pub=await check('list',{token:''})
assert(pub.every(x=>Object.keys(x).sort().join()==='end,start'))
await check('admin',{token:''},403)
assert((await check('admin',{})).rows.some(x=>x.phone==='+77770000000'))
console.log('PASS shifts, breaks, role, 30 bookings, move, cancel, manual, conflict')
