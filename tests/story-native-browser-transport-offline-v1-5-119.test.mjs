import fs from 'node:fs';
import assert from 'node:assert/strict';

// Transport integration: executes the ACTUAL production installHooks() with
// a fully offline browser mock. All network responses are synthetic; no call
// to Instagram, and absolutely no browser account is used.
const src=fs.readFileSync(new URL('../JKL_Instagram_Backup.user.js',import.meta.url),'utf8');
function prod(name, deps=[]) {
  const match=src.match(new RegExp('    (?:async )?function '+name+'\\('));
  assert.ok(match,'missing production '+name);
  const end=src.indexOf('\n    }\n',match.index);
  assert.ok(end>=0,'unterminated '+name);
  return new Function(...deps,src.slice(match.index,end+7)+'\nreturn '+name+';');
}
const ownerId='23456789', username='browserfixture';
const location={origin:'https://www.instagram.com',
  href:'https://www.instagram.com/stories/'+username+'/'};
const route=v=>{
  const u=new URL(String(v||''),location.origin);
  const m=u.pathname.match(/^\/stories\/([A-Za-z0-9._]{1,30})\/?$/);
  return m?{kind:'story-viewer',username:m[1]}:null;
};
const state={apiUnhealthy:false,feedbackRequired:false,rateLimited:false,userId:ownerId,username};
const cleanUser=x=>String(x||'').replace(/[^A-Za-z0-9._]/g,'');
const normalizePk=prod('normalizePk')();
const bestImage=prod('bestImage')(),bestVideo=prod('bestVideo')(),isVideo=prod('isVideo')();
const storyAssetKey=prod('storyAssetKey')();
const storyItemAssetKeys=prod('storyItemAssetKeys',['storyAssetKey','bestVideo','bestImage'])(
  storyAssetKey,bestVideo,bestImage);
const storyReelRoot=prod('storyReelRoot',['STORY_REEL_ROOT_KEY'])(
  'xdt_api__v1__feed__reels_media');
const net={storyNativeByUsername:new Map(),highlightTrayData:null,highlightTrayUserId:'',highlightTraySeenAt:0};
const names=new Set(['PolarisStoriesV3ReelPageStandaloneQuery']);
const candidate=prod('nativeStoryRequestCandidate')();
const invalidate=prod('invalidateNativeStoryRequestedReel',[
  'nativeStoryRequestCandidate','net','hiId'
])(candidate,net,x=>String(x||'').replace(/^highlight:/,''));
const capture=prod('captureNativeStoryReel',[
  'nativeStoryRequestCandidate','storyActiveRouteInfo','storyReelRoot','state',
  'location','hiId','cleanUser','normalizePk','storyItemAssetKeys','net',
  'isVideo','bestVideo','bestImage','storyAssetKey','currentProfile'
])(candidate,route,storyReelRoot,state,location,x=>String(x),cleanUser,
  normalizePk,storyItemAssetKeys,net,isVideo,bestVideo,bestImage,storyAssetKey,()=>'' );
const valid={data:{xdt_api__v1__feed__reels_media:{reels_media:[{
  id:ownerId,user:{id:ownerId,username},items:[{
    pk:'10001',id:'10001_'+ownerId,media_type:1,
    image_versions2:{candidates:[{
      url:'https://scontent.cdninstagram.com/v/test/photo.jpg?token=redacted',
      width:1080,height:1920,
    }]}
  }]
}]}}};
const body=new URLSearchParams({
  fb_api_req_friendly_name:'PolarisStoriesV3ReelPageStandaloneQuery',
  doc_id:'12345',
  variables:JSON.stringify({reel_ids_arr:[ownerId]})
}).toString();
const parseReq=prod('parseReq')();
const payloads=prod('nativeGraphQLResponsePayloads')();
let served=JSON.stringify(valid),fetchCalls=0,xhrCalls=0;
const window={
  fetch(){fetchCalls++;const text=served;
    return Promise.resolve({status:200,clone(){return {text:async()=>text}}});
  },
};
class FakeXHR {
  constructor(){this.responseType='';this.status=200;this.responseText=served;this.events=new Map();}
  open(method,url){this._method=method;this._url=url;}
  setRequestHeader(){}
  addEventListener(event,callback){this.events.set(event,callback);}
  send(){xhrCalls++;this.responseText=served;this.events.get('load')?.call(this);}
}
const empty=new Set();
const trayNames=new Set(['PolarisProfileStoryHighlightsTrayContentQuery']);
const trayKey='xdt_api__v1__user_id__paginated_highlights_tray_connection';
const trayConn=data=>data?.data?.[trayKey]||null;
const belongs=meta=>String(meta?.variables?.user_id||'')===ownerId;
let limits={rate:0,feedback:0,auth:0};
const context={
  window,XMLHttpRequest:FakeXHR,net,state,APP:{NAME:'Offline JKL test'},
  Headers,Request,URLSearchParams,console,
  parseReq,captureRelayContract:()=>{},HIGHLIGHT_TRAY_NAMES:trayNames,
  STORY_REEL_NAMES:names,nativeStoryRequestCandidate:candidate,GRID_NAMES:empty,REEL_NAMES:empty,
  currentProfile:()=>'',nativeGraphQLResponsePayloads:payloads,
  feedbackRequiredIn:()=>false,instagramAuthChallengeIn:()=>false,
  rateLimitCircuitBreak:()=>{limits.rate++},
  feedbackCircuitBreak:()=>{limits.feedback++},
  apiUnhealthyError:()=>{limits.auth++},
  captureNativeStoryReel:capture,
  invalidateNativeStoryRequestedReel:invalidate,
  keyedConnection:()=>null,
  GRID_CONNECTION_KEY:'not_used',REEL_CONNECTION_KEY:'not_used',
  TAGGED_CONNECTION_KEY:'not_used',HIGHLIGHT_TRAY_CONNECTION_KEY:'not_used',
  highlightTrayConn:trayConn,requestTargetsCurrentProfile:belongs,
  captureTagged:()=>{},captureGrid:()=>{},captureReels:()=>{},
};
const inject=Object.keys(context);
prod('installHooks',inject)(...inject.map(key=>context[key]))();
const endpoint='https://www.instagram.com/api/graphql/';
const renamedBody=new URLSearchParams({fb_api_req_friendly_name:'RenamedNativeStoryQuery',doc_id:'55555',variables:JSON.stringify({reel_ids_arr:[ownerId]})}).toString();
const tick=async()=>await new Promise(resolve=>setImmediate(resolve));

await window.fetch(endpoint,{method:'POST',body});
await tick();
assert.equal(fetchCalls,1,'native fetch observer must NEVER replay request');
assert.equal(net.storyNativeByUsername.get(username)?.userId,ownerId,
  'real FETCH response path captures Story on username-only route');
net.storyNativeByUsername.clear();
await window.fetch(endpoint,{method:'POST',body:renamedBody});
await tick();
assert.equal(net.storyNativeByUsername.get(username)?.userId,ownerId,
 'renamed first-party operation is accepted only with same numeric reel ID and exact Story JSON');

// Browser frameworks may call fetch(new Request(...)) instead of a string.
// The real hook must inspect the cloned request body without any replay.
const browserRequest=new Request(endpoint,{method:'POST',body});
await window.fetch(browserRequest);
await tick();
assert.equal(fetchCalls,3,'native Request-object observer adds no network call');
assert.equal(net.storyNativeByUsername.get(username)?.userId,ownerId,
  'actual fetch(Request) clone.text() path captures Story successfully');

served=JSON.stringify({errors:[{message:'missing_required_variable_value'}]})+
  '\n'+JSON.stringify(valid);
await window.fetch(endpoint,{method:'POST',body});
await tick();
assert.equal(net.storyNativeByUsername.size,0,
  'error-bearing JSON-lines FETCH response must invalidate earlier valid cache');
assert.equal(fetchCalls,4);
served=JSON.stringify(valid);
const xhr=new FakeXHR();
xhr.open('POST',endpoint);
xhr.send(body);
assert.equal(xhrCalls,1,'native XHR observer must not create extra requests');
assert.equal(net.storyNativeByUsername.get(username)?.userId,ownerId,
  'actual XHR load handler captures valid browser-native Story');

// Browser XHR may parse JSON into responseType=json before load.
const xhrJson=new FakeXHR();
xhrJson.responseType='json';
xhrJson.response=structuredClone(valid);
xhrJson.open('POST',endpoint);
xhrJson.send(body);
assert.equal(xhrCalls,2,'native XHR responseType=json requires no extra request');
assert.equal(net.storyNativeByUsername.get(username)?.userId,ownerId,
  'actual XHR JSON-object load handler captures valid Story');

served=JSON.stringify({errors:[{message:'missing_required_variable_value'}]})+
  '\n'+JSON.stringify(valid);
const xhrError=new FakeXHR();
xhrError.open('POST',endpoint);
xhrError.send(body);
assert.equal(net.storyNativeByUsername.size,0,
  'error-bearing JSON-lines XHR response must invalidate earlier valid cache');
assert.deepEqual(limits,{rate:0,feedback:0,auth:0},
  'no fabricated challenge or rate limit');
assert.equal(fetchCalls,4);
assert.equal(xhrCalls,3);

// A non-GraphQL GET must not grant cached Story data.
served=JSON.stringify(valid);
await window.fetch(endpoint,{method:'GET'});
await tick();
assert.equal(fetchCalls,5);
assert.equal(net.storyNativeByUsername.size,0);
// A verified Highlight tray is only an all-fragments-clean first-party
// native response. Never let a valid later fragment override an earlier
// GraphQL error (or the other way around).
const trayBody=new URLSearchParams({
  fb_api_req_friendly_name:'PolarisProfileStoryHighlightsTrayContentQuery',
  variables:JSON.stringify({user_id:ownerId})
}).toString();
const tray={data:{[trayKey]:{edges:[],page_info:{has_next_page:false}}}};
served=JSON.stringify(tray);
await window.fetch(endpoint,{method:'POST',body:trayBody});
await tick();
assert.deepEqual(net.highlightTrayData,tray,'valid native tray is cached');
assert.equal(net.highlightTrayUserId,ownerId);
assert.ok(Number.isFinite(net.highlightTraySeenAt));

served=JSON.stringify({errors:[{message:'partial-error'}]})+'\n'+JSON.stringify(tray);
await window.fetch(endpoint,{method:'POST',body:trayBody});
await tick();
assert.equal(net.highlightTrayData,null,'error-FIRST bundle invalidates Highlight tray');

served=JSON.stringify(tray)+'\n'+JSON.stringify({errors:[{message:'partial-error'}]});
const xhrTray=new FakeXHR();
xhrTray.open('POST',endpoint);
xhrTray.send(trayBody);
assert.equal(net.highlightTrayData,null,'error-LAST bundle invalidates Highlight tray');
assert.equal(fetchCalls,7,'each first-party fetch observed once; zero replay');
assert.equal(xhrCalls,4,'each first-party XHR observed once; zero replay');

console.log('PASS production fetch(string)+fetch(Request)+XHR(text)+XHR(json) native Story hooks, no replays; error-fragment bundles and non-GraphQL GET refused');
