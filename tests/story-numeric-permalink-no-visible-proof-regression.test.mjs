import fs from 'node:fs';
import assert from 'node:assert/strict';

/* Reproduces the user's 2026-12-31 v1.5.120 Story SOLO failure:
 * kind=story + numeric permalink, native=0, visible=0,
 * html_scripts=0 due to a PRE-SCAN guard. All data below synthetic.
 * Exercises REAL production HTML parser, source resolver, overlay,
 * click handler and file-unit builder, offline only.
 */
const src=fs.readFileSync(new URL('../JKL_Instagram_Backup.user.js',import.meta.url),'utf8');
function prod(name,deps=[]) {
  const match=src.match(new RegExp('    (?:async )?function '+name+'\\('));
  assert.ok(match,'missing source '+name);
  const end=src.indexOf('\n    }\n',match.index);
  assert.ok(end>=0,'unterminated source '+name);
  return new Function(...deps,src.slice(match.index,end+7)+'\nreturn '+name+';');
}
const username='fixture_user',uid='10000000001';
const photoId='90000000001',videoId='90000000002';
const photoUrl='https://scontent.cdninstagram.com/v/photo.jpg?token=redacted';
const videoUrl='https://scontent.cdninstagram.com/v/video.mp4?token=redacted';
const posterUrl='https://scontent.cdninstagram.com/v/poster.jpg?token=redacted';
const location={origin:'https://www.instagram.com',
  href:'https://www.instagram.com/stories/'+username+'/'+photoId+'/'};
const cleanUser=x=>String(x||'').replace(/[^A-Za-z0-9._]/g,'');
const permalink=prod('storyPermalinkInfo',['location','cleanUser'])(location,cleanUser);
const viewer=prod('storyViewerRouteInfo',['location','cleanUser'])(location,cleanUser);
const route=prod('storyActiveRouteInfo',['storyPermalinkInfo','storyViewerRouteInfo'])(permalink,viewer);
const fromUrl=prod('singleDownloadTargetFromUrl',[
  'mediaPermalinkInfo','storyPermalinkInfo','storyViewerRouteInfo'
])(()=>null,permalink,viewer);
const targetFromCurrent=prod('currentSingleDownloadTarget',[
  'singleDownloadTargetFromUrl','location','currentMediaRoot','singleDownloadTargetFromRoot'
])(fromUrl,location,()=>null,()=>null);
const state={username:'',userId:'',apiUnhealthy:false,
  rateLimited:false,feedbackRequired:false,running:false,downloading:false};
const normalizePk=prod('normalizePk')(),isVideo=prod('isVideo')(),
  bestImage=prod('bestImage')(),bestVideo=prod('bestVideo')();
const storyAssetKey=prod('storyAssetKey')();
const storyItemAssetKeys=prod('storyItemAssetKeys',
  ['storyAssetKey','bestVideo','bestImage'])(storyAssetKey,bestVideo,bestImage);
const photo={pk:photoId,media_type:1,taken_at:1790000000,
  user:{pk:uid},
  image_versions2:{candidates:[{url:photoUrl}]}};
const video={pk:videoId,media_type:2,taken_at:1790000001,
  user:{pk:uid},
  video_versions:[{url:videoUrl}],
  image_versions2:{candidates:[{url:posterUrl}]}};
const reels={reels_media:[{id:uid,user:{id:uid,pk:uid,username},
  items:[photo,video]}]};
let scripts=[{textContent:'window.__bbox = '+JSON.stringify({
  data:{xdt_api__v1__feed__reels_media:reels}
})+';'}],mediaElements=[];
const overlayNodes=[],css=new Set(),logs=[],statuses=[],downloads=[];
const body={appendChild(el){if(!overlayNodes.includes(el))overlayNodes.push(el);
  el.parentElement=body;el.isConnected=true;}};
function createButton(){
  return {
    id:'',dataset:{},style:{},disabled:false,
    parentElement:null,isConnected:false,innerHTML:'',textContent:'',
    setAttribute(){},
    classList:{add(...names){names.forEach(x=>css.add(x));},
      remove(...names){names.forEach(x=>css.delete(x));},
      contains(name){return css.has(name);}},
    remove(){this.isConnected=false;this.parentElement=null;
      const i=overlayNodes.indexOf(this);if(i>=0)overlayNodes.splice(i,1);}
  };
}
const document={
  body,createElement(name){assert.equal(name,'button');return createButton();},
  getElementById(id){return overlayNodes.find(el=>el.id===id)||null;},
  querySelectorAll(selector){
    if(selector==='video,img') return mediaElements;
    if(selector==='script') return scripts;
    throw Error('unapproved selector '+selector);
  }
};
const window={innerWidth:1920,innerHeight:1080,listeners:new Map(),
  addEventListener(name,fn,capture){this.listeners.set(name,{fn,capture});}};
const ui={box:null};
const visible=prod('storyVisibleAssetKey',[
  'window','document','storyAssetKey'])(window,document,storyAssetKey);
const after=prod('storyBootstrapObjectAfterKey')();
const bootstrap=prod('verifiedBootstrapStoryForViewer',[
  'storyActiveRouteInfo','location','cleanUser','state','document',
  'storyBootstrapObjectAfterKey','hiId','normalizePk','isVideo',
  'bestVideo','bestImage','storyAssetKey','storyItemAssetKeys'
])(route,location,cleanUser,state,document,after,x=>String(x),
  normalizePk,isVideo,bestVideo,bestImage,storyAssetKey,storyItemAssetKeys);
const diagnostics={};
assert.equal(visible(),'','actual source reports visible=0 in this fixture');
assert.equal(bootstrap(username,photoId,'',diagnostics)?.reels[0].items[0].pk,
  photoId,'exact numeric ID + same owner must inspect HTML even when visible=0');
assert.equal(diagnostics.scripts,1,'HTML scripts were actually examined');
assert.equal(diagnostics.markers,1);
assert.equal(diagnostics.permalinkMatches,1);
assert.equal(diagnostics.visibleMatches,0);

let unwantedCalls=0;
const resolver=prod('resolveStoryViewerItem',[
  'storyActiveRouteInfo','location','storyVisibleAssetKey',
  'verifiedNativeStoryForViewer','verifiedBootstrapStoryForViewer','state',
  'fetchWebStoryReel','hiId','normalizePk','storyItemAssetKeys',
  'log','isVideo','bestVideo','bestImage','storyAssetKey','cleanUser'
])(route,location,visible,()=>null,bootstrap,state,
  async()=>{unwantedCalls++;throw Error('UNEXPECTED GraphQL');},
  x=>String(x),normalizePk,storyItemAssetKeys,
  (...args)=>logs.push(args),isVideo,bestVideo,bestImage,storyAssetKey,cleanUser);
const units=prod('standaloneUnits',[
  'normalizePk','rootKind','cleanUser','currentProfile','state','isVideo',
  'bestVideo','bestImage','standaloneFilename'
])(normalizePk,(_x,t)=>t,cleanUser,()=>'',state,isVideo,bestVideo,bestImage,
  (_u,_type,_timestamp,id,ext)=>id+'.'+ext);
const singleDownloadState={busy:new Set(),eventsInstalled:false,
  lastOverlayDiagnostic:''};
const download=prod('downloadSingleTarget',[
  'state','singleDownloadState','status','log','fetchStandaloneMediaInfo',
  'resolveStoryViewerItem','visibleStoryDomUnit','normalizePk','standaloneUnits',
  'downloadStandaloneAttempt','downloadStandaloneFile','sleep','APP','setTimeout'
])(state,singleDownloadState,(...args)=>statuses.push(args),
  (...args)=>logs.push(args),
  async()=>{unwantedCalls++;throw Error('UNEXPECTED media-info');},
  resolver,()=>{throw Error('UNEXPECTED DOM fallback');},
  normalizePk,units,async()=>{throw Error('UNEXPECTED visible-only transfer');},
  async file=>downloads.push(file),async()=>{}, {DOWNLOAD_DELAY:0},()=>{});
const anchor=prod('storyFloatingAnchor',[
  'storyViewerRouteInfo','storyPermalinkInfo','location','window','document','ui'
])(viewer,permalink,location,window,document,ui);
const apply=prod('applySingleDownloadTarget')();
const fromButton=prod('singleDownloadTargetFromButton',[
  'canonicalShortcode','cleanUser','storyViewerRouteInfo','location',
  'currentSingleDownloadTarget'
])(x=>String(x||''),cleanUser,viewer,location,targetFromCurrent);
const ensure=prod('ensureCurrentDownloadButton',[
  'document','singleDownloadIconHtml'
])(document,()=>'<svg></svg>');
const place=prod('placeCurrentDownloadButton',[
  'document','currentMediaOverlayHost','largestCurrentMedia'
])(document,()=>null,()=>null);
const refresh=prod('refreshCurrentDownloadButton',[
  'currentSingleDownloadTarget','document','currentMediaRoot','largestCurrentMedia',
  'storyFloatingAnchor','currentMediaOverlayHost','singleDownloadState','log',
  'ensureCurrentDownloadButton','applySingleDownloadTarget',
  'placeCurrentDownloadButton','state'
])(targetFromCurrent,document,()=>null,()=>null,anchor,()=>null,
  singleDownloadState,(...args)=>logs.push(args),ensure,apply,place,state);
const fromEvent=prod('singleDownloadButtonFromEvent')();
const click=prod('handleSingleDownloadClick',[
  'singleDownloadButtonFromEvent','singleDownloadTargetFromButton',
  'log','status','downloadSingleTarget'
])(fromEvent,fromButton,(...args)=>logs.push(args),
  (...args)=>statuses.push(args),download);
const press=prod('handleSingleDownloadPress',['singleDownloadButtonFromEvent'])(fromEvent);
const install=prod('installSingleDownloadEvents',[
  'singleDownloadState','window','handleSingleDownloadPress','handleSingleDownloadClick'
])(singleDownloadState,window,press,click);
install();
const doClick=async()=>{
  refresh();
  const button=document.getElementById('jkl-current-download');
  assert.ok(button,'top-right overlay exists even when IMG/VIDEO not available');
  assert.equal(button.dataset.targetKind,'story');
  assert.equal(button.dataset.mediaId,location.href.match(/\/(\d+)\/?$/)[1]);
  assert.equal(button.dataset.username,username);
  assert.ok(button.style.top && button.style.left);
  const event={target:{closest:()=>button},
    preventDefault(){},stopPropagation(){},stopImmediatePropagation(){}};
  window.listeners.get('click').fn(event);
  await new Promise(resolve=>setImmediate(resolve));
};
await doClick();
assert.equal(downloads.length,1,
 'one actual top-right click must download one exact HTML-proved photo');
assert.equal(downloads[0].id,photoId);
assert.equal(downloads[0].ext,'jpg');
assert.equal(downloads[0].url,photoUrl);
assert.equal(unwantedCalls,0,'zero extra Story or media-info requests');

location.href='https://www.instagram.com/stories/'+username+'/'+videoId+'/';
await doClick();
assert.equal(downloads.length,2);
assert.equal(downloads[1].id,videoId);
assert.equal(downloads[1].ext,'mp4');
assert.equal(downloads[1].url,videoUrl);

// When a CDN image is visibly present but disagrees with the verified
// numeric Story media ID, stop. A DOM fallback must NEVER silently save
// that unrelated image as the identified Story.
const unrelated={
  tagName:'IMG',
  src:'https://scontent.cdninstagram.com/v/unrelated.jpg',
  currentSrc:'https://scontent.cdninstagram.com/v/unrelated.jpg',
  getBoundingClientRect:()=>({
    left:735,top:65,width:450,height:850,right:1185,bottom:915,
  }),
  closest:()=>null,
};
mediaElements=[unrelated];
location.href='https://www.instagram.com/stories/'+username+'/'+photoId+'/';
await doClick();
assert.equal(downloads.length,2,'conflicting visible CDN asset cannot be downloaded');
assert.ok(logs.some(args=>String(args[0]).includes('local proof conflict')),
  'exact HTML media versus visible asset mismatch must fail before DOM fallback');
mediaElements=[];

const previous=downloads.length;
location.href='https://www.instagram.com/stories/'+username+'/';
refresh();
const noIdButton=document.getElementById('jkl-current-download');
assert.equal(noIdButton?.dataset.targetKind,'story-viewer');
const evt={target:{closest:()=>noIdButton},
 preventDefault(){},stopPropagation(){},stopImmediatePropagation(){}};
window.listeners.get('click').fn(evt);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(downloads.length,previous,
  'no numeric ID and no visible asset MUST NOT use HTML fallback');

location.href='https://www.instagram.com/stories/'+username+'/'+photoId+'/';
scripts=[];
await doClick();
assert.equal(downloads.length,previous,
  'numeric permalink alone without any verified HTML/native item cannot download');
assert.ok(logs.some(args=>String(args[0]).includes('SINGLE STORY local proof absent') &&
  String(args[0]).includes('html_scripts=0')));
assert.equal(unwantedCalls,0);
console.log('PASS REAL top-right overlay click -> numeric Story ID + no visible CDN -> preloaded HTML photo/video; username-only and missing HTML fail safely, no network');
