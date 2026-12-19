import http from 'node:http'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {handle} from './engine.mjs'
const db=fs.existsSync('calendar.json')?JSON.parse(fs.readFileSync('calendar.json')):{}
const store={async getWithMetadata(k){return db[k]},async setJSON(k,data,opt){
if(opt.onlyIfNew?!!db[k]:db[k]?.etag!==opt.onlyIfMatch)return {modified:false}
let next={...db,[k]:{data,etag:randomUUID()}}
fs.writeFileSync('calendar.tmp',JSON.stringify(next));fs.renameSync('calendar.tmp','calendar.json');Object.assign(db,next);return {modified:true}}}
const key=process.env.BARBER_KEY||randomUUID()
http.createServer(async(req,res)=>{
const u=new URL(req.url,'http://localhost:4195')
if(u.pathname==='/.netlify/functions/calendar'){
let body='';req.setEncoding('utf8');for await(const c of req)body+=c
let r=await handle(new Request(u,{method:'POST',headers:req.headers,body}),store,key)
res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return}
const p=u.pathname==='/'?'/index.html':u.pathname
if(!['/index.html','/admin.html'].includes(p)){res.writeHead(404);res.end();return}
res.setHeader('content-type','text/html;charset=utf-8');res.end(fs.readFileSync('public'+p))
}).listen(4195,'127.0.0.1',()=>console.log('http://127.0.0.1:4195/    http://127.0.0.1:4195/admin.html   Ключ мастера:',key))
