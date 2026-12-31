import fs from 'node:fs';
import assert from 'node:assert/strict';

/* Fully offline production-function tests. No Instagram/network calls.
 * All URLs and Story identifiers are synthetic. */
const src=fs.readFileSync(new URL('../JKL_Instagram_Backup.user.js', import.meta.url),'utf8');
function prod(name,deps=[]) {
  const match=src.match(new RegExp('    (?:async )?function '+name+'\\('));
  assert.ok(match,'missing production '+name);
  const end=src.indexOf('\n    }\n',match.index);
  assert.ok(end>=0,'unterminated production '+name);
  return new Function(...deps,src.slice(match.index,end+7)+'\nreturn '+name+';');
}
const cleanUser=x=>String(x||'').replace(/[^A-Za-z0-9._]/g,'');
const username='fixture_owner';
const mediaId='90000000001';
const imageUrl='https://scontent.cdninstagram.com/v/test/visible-photo.jpg?stp=redacted';
const videoUrl='https://scontent.cdninstagram.com/v/test/visible-video.mp4?token=redacted';
const location={origin:'https://www.instagram.com',
  href:'https://www.instagram.com/stories/'+username+'/'};
const storyAssetKey=prod('storyAssetKey')();
const storyPermalinkInfo=prod('storyPermalinkInfo',['location','cleanUser'])(location,cleanUser);
const storyViewerRouteInfo=prod('storyViewerRouteInfo',['location','cleanUser'])(location,cleanUser);
const storyActiveRouteInfo=prod('storyActiveRouteInfo',
  ['storyPermalinkInfo','storyViewerRouteInfo'])(storyPermalinkInfo,storyViewerRouteInfo);
const window={innerWidth:1920,innerHeight:1080};
const large={left:635,right:1285,top:65,bottom:1015,width:650,height:950};
const small={left:670,right:850,top:200,bottom:420,width:180,height:220};
const el=(tag,url,rect=large)=>({
  tagName:tag.toUpperCase(),currentSrc:url,src:url,
  closest:()=>null,getAttribute:()=>null,getBoundingClientRect:()=>rect
});
let visible=[el('img',imageUrl)];
const document={querySelectorAll:()=>visible};
const candidate=prod('visibleStoryDomCandidate',
  ['window','document','storyAssetKey'])(window,document,storyAssetKey);
const unit=prod('visibleStoryDomUnit',
  ['storyActiveRouteInfo','location','visibleStoryDomCandidate',
   'cleanUser','sanitize','datePart'])(storyActiveRouteInfo,location,candidate,
  cleanUser,x=>x,()=> '2026_12_31');

let found=candidate();
assert.equal(found?.url,imageUrl);
assert.equal(found?.ext,'jpg');
let file=unit({kind:'story-viewer',username});
assert.equal(file?.url,imageUrl);
assert.equal(file?.type,'STORY');
assert.equal(file?.id,'','no fabricated Instagram pk');
assert.equal(file?.visibleOnly,true);
assert.match(file.filename,/STORY VISIBLE NON INDEXEE/);
assert.match(file.filename,/source-[0-9a-f]{8}\.jpg$/);
assert.equal(file.username,username);

visible=[el('img',imageUrl),el('img','https://scontent.cdninstagram.com/v/test/another.jpg',small)];
assert.equal(unit({kind:'story-viewer',username})?.url,imageUrl,
  'a tiny decoration cannot displace one uniquely visible Story');
visible=[el('img',imageUrl),el('img','https://scontent.cdninstagram.com/v/test/another.jpg',large)];
assert.equal(unit({kind:'story-viewer',username}),null,
  'two equally prominent images are ambiguous');

visible=[el('video',videoUrl)];
found=candidate();
assert.equal(found?.ext,'mp4');
assert.equal(unit({kind:'story-viewer',username})?.ext,'mp4');
visible=[el('video','blob:https://www.instagram.com/abcdef')];
assert.equal(candidate(),null,'a blob video cannot be mistaken for an MP4');
assert.equal(unit({kind:'story-viewer',username}),null);
visible=[el('video','blob:https://www.instagram.com/abcdef'),
  el('img','https://scontent.cdninstagram.com/v/test/background.jpg',small)];
assert.equal(unit({kind:'story-viewer',username}),null,
  'poster/background is not a substitute for a blob video');
const broad={left:600,right:1320,top:50,bottom:1030,width:720,height:980};
const playing={left:760,right:1160,top:220,bottom:850,width:400,height:630};
visible=[
  el('img','https://scontent.cdninstagram.com/v/test/blurred-background.jpg',broad),
  el('video','blob:https://www.instagram.com/abcdef',playing),
];
assert.equal(candidate(),null,
  'a larger blurred background must not be downloaded instead of a central blob video');
visible=[el('img','https://other.example.com/test.jpg')];
assert.equal(candidate(),null,'non-Instagram CDN is never accepted');
visible=[el('img','data:image/png;base64,aa')];
assert.equal(candidate(),null,'data URLs are never accepted');
visible=[el('img','https://scontent.cdninstagram.com/v/test/not-a-file.txt')];
assert.equal(candidate(),null,'unknown format refused');

visible=[el('img',imageUrl)];
assert.equal(unit({kind:'story-viewer',username:'another'}),null);
location.href='https://www.instagram.com/stories/'+username+'/'+mediaId+'/';
assert.equal(unit({kind:'story',username,mediaId})?.url,imageUrl);
assert.equal(unit({kind:'story',username,mediaId:'90000000002'}),null);
assert.equal(unit({kind:'story-viewer',username}),null,
  'a viewer button cannot be reused after navigation to a permalink');
location.href='https://www.instagram.com/stories/'+username+'/';

const state={running:false,downloading:false,feedbackRequired:false,
  rateLimited:false,apiUnhealthy:false};
const singleDownloadState={busy:new Set()};
const logs=[],statuses=[],saved=[];
let apiCalls=0,normalRetries=0,normalFiles=0;
let resolverMode='missing';
const resolver=async()=>{
  if(resolverMode==='mismatch')
    throw new Error('SINGLE STORY: identité du compte contradictoire.');
  throw new Error('SINGLE STORY: aucune Story native vérifiée pour le lecteur ; aucune requête Instagram supplémentaire effectuée.');
};
const download=prod('downloadSingleTarget',[
  'state','singleDownloadState','status','log','fetchStandaloneMediaInfo',
  'resolveStoryViewerItem','visibleStoryDomUnit','normalizePk','standaloneUnits',
  'downloadStandaloneAttempt','downloadStandaloneFile','sleep','APP','setTimeout'
])(state,singleDownloadState,(...x)=>statuses.push(x),(...x)=>logs.push(x),
  async()=>{apiCalls++;throw Error('UNEXPECTED media-info');},resolver,unit,
  x=>String(x?.pk||x?.id||''),()=>{normalFiles++;throw Error('UNEXPECTED native unit');},
  async file=>saved.push(file),async()=>{normalRetries++;throw Error('UNEXPECTED native retry');},
  async()=>{}, {DOWNLOAD_DELAY:0},()=>{});

await download({kind:'story-viewer',username,key:'story-viewer:'+username});
assert.equal(saved.length,1,'explicit click saves exactly one visible Story file');
assert.equal(saved[0].visibleOnly,true);
assert.equal(saved[0].id,'');
assert.equal(apiCalls,0,'no API or GraphQL request');
assert.equal(normalRetries,0,'no retry storm');
assert.equal(normalFiles,0,'native archival path never treats visible mode as verified');
assert.ok(logs.some(x=>x[0].includes('VISIBLE NON INDEXÉ')),
  'visible-only attribution is explicitly logged');

saved.length=0;
resolverMode='mismatch';
await download({kind:'story-viewer',username,key:'story-viewer:'+username});
assert.equal(saved.length,0,'identity contradiction never triggers DOM fallback');

resolverMode='missing';
visible=[el('video','blob:https://www.instagram.com/abcdef')];
await download({kind:'story-viewer',username,key:'story-viewer:'+username});
assert.equal(saved.length,0,'blob video must never download its poster');
assert.equal(apiCalls,0);
assert.ok(statuses.some(x=>String(x[0]).includes('non vérifiable')),
  'unavailable direct file must emit honest user-visible error');

visible=[el('video',videoUrl)];
location.href='https://www.instagram.com/stories/'+username+'/'+mediaId+'/';
await download({kind:'story',username,mediaId,key:'story:'+mediaId});
assert.equal(saved.length,1);
assert.equal(saved[0].ext,'mp4');
assert.equal(saved[0].id,'');
assert.equal(apiCalls,0);
assert.equal(normalRetries,0);
assert.equal(src.match(/@version\s+([0-9.]+)/)?.[1],'1.5.120');

console.log('PASS production Story SOLO explicit visible CDN fallback: photo/video, no invented media ID, zero API/retry, 13+ refusal and route cases');
