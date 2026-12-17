import fs from 'node:fs'
import assert from 'node:assert/strict'
import {stripTypeScriptTypes} from 'node:module'
const book=JSON.parse(fs.readFileSync('book.json','utf8'))
const js=stripTypeScriptTypes(fs.readFileSync('lessons.ts','utf8').replace("import base from './book.json'",'const base='+JSON.stringify(book)+';'))
const {lessons,transfers}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
assert.equal(book.cards.length,51)
assert.equal(lessons.length,10)
assert.equal(transfers.length,lessons.length)
let total=0
for(const [i,q] of lessons.entries()){
 const tidy=s=>s.replace(/\s+/g,' ').trim()
 assert.equal(tidy(q.rows.map(x=>x.frame+' '+x.slot).join(' ')),tidy(q.sample))
 assert.equal(q.points.length,q.type==='email'?3:2)
 assert.equal(transfers[i].length,q.points.length+1)
 for(const r of q.rows){
 assert(r.slot&&r.ko&&r.role&&!/^\d+ /.test(r.ko))
 assert(r.frame||['서명','맺음말'].includes(r.role),JSON.stringify(r))
 total++
 }
}
console.log('Validated',total,'answer segments and',transfers.length,'transfers')
