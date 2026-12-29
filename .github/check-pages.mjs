// Run on the Git index locally and on a clean checkout in Actions. No install required.
import {execFileSync} from 'node:child_process'
import {posix as path} from 'node:path'
import {strict as assert} from 'node:assert'
import {Script} from 'node:vm'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16<<20})
const files=new Set(git('ls-files','-z').split('\0').filter(Boolean))
const read=file=>git('show',':'+file)
const streams=JSON.parse(read('.github/streams.json'))
const routes=JSON.parse(read('playback/films.js').split('=')[1].trim().replace(/;$/,''))
for(const [key,[folder,sizes]] of Object.entries(routes)){
  assert(streams[key]?.startsWith(folder.split('/')[1]),key)
  assert(streams[folder+'/source.m3u8'],folder)
  assert(streams['signed79/'+folder.split('/')[1]+'.mp4'],key)
  for(const i of sizes.keys())assert(streams[folder+'/r'+i+'.m3u8'],folder)
}
for(const file of files)assert(!/^(?:streaming\/|(?:media|arcana\/plates)\/.*\.mp4$)/.test(file),'Use the R2 publisher: '+file)
for(const page of ['arcana/milestones.js','arcana/motion.html','arcana/updates.json']){
  for(const [film] of read(page).matchAll(/plates\/[a-f0-9]+\.mp4/g))assert(routes['arcana/'+film],film)
}
function asset(url,base=''){
  const target=path.normalize(path.join(base,url.split(/[?#]/)[0]))
  assert(files.has(target)||routes[target],'Missing from release: '+target)
  return target
}
for(const f of files){
  assert(!/(^|\/)(\.env(\..*)?|feed\.d|node_modules|inputs|.*\.(blend\d*|db|sqlite3?|pem|key))($|\/)/i.test(f),f)
}
const index=read('index.html'), registry=read('arcana.js'),loader=read('model/real/drawings.js')
const cards=JSON.parse(registry.match(/const items = (\[[\s\S]*?\n  \]);/)[1])
assert.equal(cards.length,22)
const active=new Set()
cards.forEach(([id,title,icon,cover,url],n)=>{
  if(!url)return
  assert.equal(url,'?figure='+n+'#top',title)
  asset(cover,'media')
  assert(new RegExp('^    '+n+': \\["model/','m').test(registry),title)
  active.add(n)
})
const sources=new Set(['playback/player.js','playback/films.js','arcana.js','contact.js','deck.js','model/real/drawings.js','model/empress.js','arcana/app.js','arcana/studio.js','arcana/guide-art.js'])
for(const hit of registry.matchAll(/"(model\/[^"]+?\.js(?:\?[^"]+)?)"/g))asset(hit[1])
for(const hit of index.matchAll(/(?:src|href)="([^"/:]+(?:\/[^":]+)?\.(?:js|css)(?:\?[^"]*)?)"/g))asset(hit[1])
for(const [,n,key] of loader.matchAll(/(\d+):\['([ivx]+)',/g)){
 assert(active.has(+n),key)
 const base='model/real/'+key
 const source=asset(key+'.js',base);sources.add(source)
 const code=read(source)
 assert(!/\.mp4\b/i.test(code),source)
 for(const m of code.matchAll(/['"](\.\/[^'"]+\.(?:js|png|webp|jpg|bin)(?:\?[^'"]*)?)['"]/g))asset(m[1],base)
}
const updates=JSON.parse(read('arcana/updates.json'))
const room=read('arcana/motion.html')
// Card anchors are resolved by the Guide registry. Film anchors are defined in the player.
const guideCards=JSON.parse(read('arcana/briefs.js').match(/const bios=(\[.*\]);/s)[1])
const guideIds=new Set(guideCards.map(([id])=>id))
assert(room.includes('src="briefs.js')&&room.includes('bios.findIndex'))
for(const file of ['door.js','world.html','three.min.js','credits.txt','valley.js'])asset(file,'arcana/ashes')
sources.add('arcana/ashes/valley.js')
assert(room.includes('id="enterRealm"')&&room.includes('ashes/door.js'))
assert(index.includes('arcana/motion.html?enter=realm#XIII')&&guideIds.has('XIII'))
for(const u of updates){
 asset(u.src,'arcana');asset(u.thumb,'arcana')
 if(!u.link||u.link===u.src)continue
 if(u.link.startsWith('motion.html#')){
   const id=u.link.slice('motion.html#'.length)
   assert(guideIds.has(id)||room.includes(JSON.stringify(id)),u.link)
 }
 else assert(active.has(Number(u.link.match(/^\.\.\/\?figure=(\d+)#top$/)?.[1])),u.link)
}
for(const f of sources){
 const source=read(f)
 assert(!/localhost:187|127\.0\.0\.1:187|[a-z]:[\\/]+Users[\\/]|activity\.sqlite|\/context\.json/i.test(source),f)
 if(f.startsWith('model/real/')&&f!=='model/real/drawings.js')execFileSync(process.execPath,['--input-type=module','--check'],{input:source})
 else new Script(source,{filename:f})
}
const tree=git('write-tree').trim()
const size=git('ls-tree','-rl',tree).split('\n').reduce((s,line)=>s+Number(line.match(/blob \w+\s+(\d+)/)?.[1]||0),0)
assert(size<1024**3,'Pages budget exceeded')
console.log(tree,active.size+' cards, '+updates.length+' Live links, '+(size/1048576).toFixed(1)+' MiB tracked')
