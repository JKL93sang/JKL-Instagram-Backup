import fs from 'node:fs';
import assert from 'node:assert/strict';

/* Exactly the user's top-right Story overlay click path, OFFLINE.
 * Execute real production target, overlay placement, event registration,
 * click handler and SINGLE controller; simulate browser only at boundaries.
 * No contact with Instagram, no network requests and no user content. */
const src=fs.readFileSync(new URL('../JKL_Instagram_Backup.user.js',import.meta.url),'utf8');
function prod(name,deps=[]) {
  const match=src.match(new RegExp('    (?:async )?function '+name+'\\('));
  assert.ok(match,'missing production function '+name);
  const end=src.indexOf('\n    }\n',match.index);
  assert.ok(end>=0,'unterminated function '+name);
  return new Function(...deps,src.slice(match.index,end+7)+'\nreturn '+name+';');
}
const username='fixture_story',storyId='90000000001';
const location={origin:'https://www.instagram.com',
  href:'https://www.instagram.com/stories/'+username+'/'};
const cleanUser=x=>String(x||'').replace(/[^A-Za-z0-9._]/g,'');
const viewer=prod('storyViewerRouteInfo',['location','cleanUser'])(location,cleanUser);
const permalink=prod('storyPermalinkInfo',['location','cleanUser'])(location,cleanUser);
const fromUrl=prod('singleDownloadTargetFromUrl',[
  'mediaPermalinkInfo','storyPermalinkInfo','storyViewerRouteInfo'
])(()=>null,permalink,viewer);
const targetFromCurrent=prod('currentSingleDownloadTarget',[
  'singleDownloadTargetFromUrl','location','currentMediaRoot','singleDownloadTargetFromRoot'
])(fromUrl,location,()=>null,()=>null);

const target=targetFromCurrent();
assert.deepEqual(target,{kind:'story-viewer',route:'story',username,
  mediaId:'',shortcode:'',key:'story-viewer:'+username});
const rect={left:700,top:100,right:1220,bottom:920,width:520,height:820};
const media={
  tagName:'IMG',
  getBoundingClientRect:()=>rect,
  closest:()=>null,
};
const nodes=[];
const css=new Set();
let attrs={};
const button={
  id:'',dataset:{},style:{},innerHTML:'',textContent:'',disabled:false,
  parentElement:null,isConnected:false,
  classList:{
    add(...names){names.forEach(x=>css.add(x));},
    remove(...names){names.forEach(x=>css.delete(x));},
    contains(name){return css.has(name);}
  },
  setAttribute(name,value){attrs[name]=value;},
  remove(){const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1);
    this.isConnected=false;this.parentElement=null;},
};
const body={
  appendChild(el){if(!nodes.includes(el))nodes.push(el);
    el.parentElement=body;el.isConnected=true;}
};
const document={
  body,createElement(name){assert.equal(name,'button');return button;},
  getElementById(id){return nodes.find(x=>x.id===id)||null;},
  querySelectorAll(selector){
    assert.equal(selector,'video,img');
    return [media];
  },
};
const window={innerWidth:1920,innerHeight:1080,listeners:new Map(),
  addEventListener(name,fn,capture){
    this.listeners.set(name,{fn,capture});
  },
};
const ui={box:null};
const anchor=prod('storyFloatingAnchor',[
  'storyViewerRouteInfo','storyPermalinkInfo','location','window','document','ui'
])(viewer,permalink,location,window,document,ui);
const expected=anchor(target);
assert.ok(expected.left>window.innerWidth/2 && expected.left<rect.right,
  'top-right button is placed along the visible Story, not on the panel');
assert.equal(expected.top,rect.top+56);

const apply=prod('applySingleDownloadTarget')();
const targetButton=prod('singleDownloadTargetFromButton',[
  'canonicalShortcode','cleanUser','storyViewerRouteInfo','location',
  'currentSingleDownloadTarget'
])(x=>String(x||''),cleanUser,viewer,location,targetFromCurrent);
const ensure=prod('ensureCurrentDownloadButton',[
  'document','singleDownloadIconHtml'
])(document,()=>'<svg aria-hidden="true"></svg>');
const place=prod('placeCurrentDownloadButton',[
  'document','currentMediaOverlayHost','largestCurrentMedia'
])(document,()=>null,()=>media);
const state={running:false,downloading:false,
  feedbackRequired:false,rateLimited:false,apiUnhealthy:false};
const singleDownloadState={
  busy:new Set(),eventsInstalled:false,lastOverlayDiagnostic:''
};
const log=[],statuses=[],saved=[],resolved=[];
let unplannedRequests=0,mode='native',fallbackLookups=0;
const download=prod('downloadSingleTarget',[
  'state','singleDownloadState','status','log','fetchStandaloneMediaInfo',
  'resolveStoryViewerItem','visibleStoryDomUnit','normalizePk','standaloneUnits',
  'downloadStandaloneAttempt','downloadStandaloneFile','sleep','APP','setTimeout'
])(state,singleDownloadState,(...args)=>statuses.push(args),
  (...args)=>log.push(args),
  async()=>{unplannedRequests++;throw Error('UNEXPECTED media-info');},
  async target=>{
    resolved.push(target);
    if(mode==='missing')
      throw Error('SINGLE STORY: aucune Story native vérifiée pour le lecteur ; aucune requête Instagram supplémentaire effectuée.');
    if(mode==='contradiction')
      throw Error('SINGLE STORY: identité du compte contradictoire.');
    return {pk:storyId};
  },
  target=>{
    fallbackLookups++;
    assert.deepEqual(target,{kind:'story-viewer',route:'story',username,
      mediaId:'',shortcode:'',key:'story-viewer:'+username});
    return {id:'',visibleOnly:true,type:'STORY',username,
      url:'https://scontent.cdninstagram.com/v/a/visible.jpg',
      filename:'STORY VISIBLE NON INDEXEE.jpg',ext:'jpg'};
  },
  x=>String(x?.pk||x?.id||''),
  (item,type,id)=>{
    assert.equal(item.pk,storyId);assert.equal(type,'STORY');
    assert.equal(id,storyId);
    return [{id:storyId,type:'STORY',url:'https://scontent.cdninstagram.com/v/a/example.jpg'}];
  },
  async file=>{assert.equal(file.visibleOnly,true);saved.push(file);},
  async file=>{saved.push(file);},
  async()=>{}, {DOWNLOAD_DELAY:0},()=>{});
const refresh=prod('refreshCurrentDownloadButton',[
  'currentSingleDownloadTarget','document','currentMediaRoot','largestCurrentMedia',
  'storyFloatingAnchor','currentMediaOverlayHost','singleDownloadState','log',
  'ensureCurrentDownloadButton','applySingleDownloadTarget',
  'placeCurrentDownloadButton','state'
])(targetFromCurrent,document,()=>({}),()=>media,anchor,()=>null,
  singleDownloadState,(...a)=>log.push(a),ensure,apply,place,state);
refresh();
assert.equal(document.getElementById('jkl-current-download'),button);
assert.equal(button.dataset.targetKind,'story-viewer');
assert.equal(button.dataset.username,username);
assert.equal(button.dataset.mediaId,'');
assert.equal(button.dataset.placement,'viewport-pinned-story');
assert.equal(button.style.left,expected.left+'px');
assert.equal(button.style.top,expected.top+'px');
assert.equal(button.parentElement,body);
assert.equal(attrs['aria-label'],'Télécharger la story affichée uniquement');
assert.deepEqual(targetButton(button),target);

const fromEvent=prod('singleDownloadButtonFromEvent')();
const click=prod('handleSingleDownloadClick',[
  'singleDownloadButtonFromEvent','singleDownloadTargetFromButton',
  'log','status','downloadSingleTarget'
])(fromEvent,targetButton,(...a)=>log.push(a),
  (...a)=>statuses.push(a),download);
const press=prod('handleSingleDownloadPress',['singleDownloadButtonFromEvent'])(fromEvent);
const install=prod('installSingleDownloadEvents',[
  'singleDownloadState','window','handleSingleDownloadPress','handleSingleDownloadClick'
])(singleDownloadState,window,press,click);
install();
assert.ok(singleDownloadState.eventsInstalled);
assert.equal(window.listeners.get('click')?.capture,true,
  'floating click must be intercepted before Instagram bubbling');
assert.ok(window.listeners.get('pointerdown')?.capture);
assert.ok(window.listeners.get('mousedown')?.capture);
const flags={prevented:0,propagated:0,immediate:0};
const event={
  target:{closest(selector){
    assert.match(selector,/#jkl-current-download/);
    return button;
  }},
  preventDefault(){flags.prevented++;},
  stopPropagation(){flags.propagated++;},
  stopImmediatePropagation(){flags.immediate++;},
};
window.listeners.get('pointerdown').fn(event);
assert.equal(flags.immediate,1);
window.listeners.get('click').fn(event);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(flags.prevented,1);
assert.ok(flags.propagated>=2 && flags.immediate>=2);
assert.equal(unplannedRequests,0);
assert.deepEqual(resolved,[target],
  'the literal top-right overlay click reaches Story SOLO resolver with correct viewer identity');
assert.equal(saved.length,1,'one click performs one mocked download');
assert.equal(saved[0].id,storyId);
assert.equal(state.downloading,false);
assert.ok(log.some(x=>String(x[0]).includes('Single download requested: kind=story-viewer')));
assert.ok(log.some(x=>String(x[0]).includes('Single download: story affichée')));

// Same actual top-right click enters the visible-only fallback when
// the Story resolver has NO native or HTML proof. No API and no fake PK.
mode='missing';
refresh();
window.listeners.get('click').fn(event);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(saved.length,2,'a single click reaches visible-only fallback');
assert.equal(saved[1].visibleOnly,true);
assert.equal(saved[1].id,'');
assert.equal(fallbackLookups,1);
assert.equal(unplannedRequests,0);

// A contradictory owner remains a hard failure, NEVER a DOM fallback.
mode='contradiction';
refresh();
window.listeners.get('click').fn(event);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(saved.length,2);
assert.equal(fallbackLookups,1);
assert.ok(log.some(x=>String(x[0]).includes('identité du compte contradictoire')));

// Stale button after navigation must be rejected, never substituted with
// a different Story from a new URL.
location.href='https://www.instagram.com/stories/'+username+'/'+storyId+'/';
assert.equal(targetButton(button),null);
window.listeners.get('click').fn(event);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(saved.length,2,'stale viewer button cannot trigger a new transfer');
assert.ok(log.some(x=>String(x[0]).includes('click ignored')));
assert.equal(unplannedRequests,0);

console.log('PASS real source TOP-RIGHT Story overlay: native, visible-only fallback, identity contradiction and stale-route refusal; zero network');
