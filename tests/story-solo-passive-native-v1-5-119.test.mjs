import fs from 'node:fs';
import assert from 'node:assert/strict';

const src = fs.readFileSync(new URL('../JKL_Instagram_Backup.user.js', import.meta.url), 'utf8');
function extract(name, async = false) {
  const opening = '    ' + (async ? 'async function ' : 'function ') + name + '(';
  const i = src.indexOf(opening);
  assert.ok(i >= 0, 'Production function not found: '+name);
  const j = src.indexOf('\n    }\n',i);
  assert.ok(j > i, 'Unterminated function: '+name);
  return src.slice(i,j+7);
}
const key='https://cdninstagram.com/media/item-one.jpg';
const ownerId='23456789', username='testviewer';
const location={origin:'https://www.instagram.com',
  href:'https://www.instagram.com/stories/'+username+'/'};
const route=v=> {
  const u=new URL(String(v||''),location.origin);
  const m=u.pathname.match(/^\/stories\/([A-Za-z0-9._]{1,30})\/?$/);
  return m ? {username:m[1],kind:'story-viewer'} : null;
};
const state={apiUnhealthy:false,feedbackRequired:false,rateLimited:false,
  username, userId:ownerId};
const net={storyNativeByUsername:new Map()};
const cleanUser=x=>String(x||'').replace(/[^A-Za-z0-9._]/g,'');
const pk=v=>String(v?.pk||v?.id||'').split('_')[0];
const sr=data=>data?.data?.xdt_api__v1__feed__reels_media||null;
const candidate=new Function(extract('nativeStoryRequestCandidate')+'\nreturn nativeStoryRequestCandidate;')();
const capture=new Function('nativeStoryRequestCandidate','storyActiveRouteInfo',
  'storyReelRoot','state','location','hiId','cleanUser','normalizePk',
  'storyItemAssetKeys','net','isVideo','bestVideo','bestImage','storyAssetKey','currentProfile',
  extract('captureNativeStoryReel')+'\nreturn captureNativeStoryReel;'
)(candidate,route,sr,state,
  location,x=>String(x||'').replace(/^highlight:/,''),cleanUser,pk,
  x=>new Set([x?.display_url||''].filter(Boolean)),net,
  x=>Boolean(x?.video_url),x=>x?.video_url||'',
  x=>x?.display_url||'',x=> {
    try {const u=new URL(String(x||''));return u.hostname.endsWith('cdninstagram.com')?u.pathname:'';}
    catch{return '';}
  },()=>'' );
const verify=new Function('cleanUser','storyActiveRouteInfo','location','net','state',
  extract('verifiedNativeStoryForViewer')+'\nreturn verifiedNativeStoryForViewer;'
)(cleanUser,route,location,net,state);
const meta={friendly:'PolarisStoriesV3ReelPageStandaloneQuery',
  variables:{reel_ids_arr:[ownerId]}};
const one={pk:'999991',display_url:key};
const reel={id:ownerId,user:{id:ownerId,username},items:[one]};
const payload={data:{xdt_api__v1__feed__reels_media:{reels_media:[reel]}}};
assert.equal(capture(payload,meta),true,'identical route, owner and native request must be accepted');
assert.equal(verify(username)?.userId,ownerId);
assert.equal(verify('another'),null,'foreign username cannot see native evidence');
let outgoing=0;
const fetchWebStoryReel=new Function('storyActiveRouteInfo','verifiedNativeStoryForViewer',
  'location','net','APP','webRelayGql','storyReelsFromPayload','STORY_REEL_ROOT_KEY',
  extract('fetchWebStoryReel',true)+'\nreturn fetchWebStoryReel;'
)(route,verify,location,net,{STORY_REEL_FALLBACK_DOC:'1'},
  async()=>{outgoing++;throw Error('UNEXPECTED GRAPHQL REQUEST');},()=>[],
  'xdt_api__v1__feed__reels_media');
assert.deepEqual((await fetchWebStoryReel(ownerId,false,'SINGLE STORY viewer'))?.[0]?.items,[one]);
assert.equal(outgoing,0,'SOLO must never replay guessed GraphQL request');

const resolver=new Function('storyActiveRouteInfo','location','storyVisibleAssetKey',
  'verifiedNativeStoryForViewer','verifiedBootstrapStoryForViewer','state','fetchWebStoryReel','hiId',
  'normalizePk','storyItemAssetKeys','log',
  'isVideo','bestVideo','bestImage','storyAssetKey','cleanUser',
  extract('resolveStoryViewerItem',true)+'\nreturn resolveStoryViewerItem;'
)(route,location,()=>'/media/item-one.jpg',verify,()=>null,state,
  fetchWebStoryReel,x=>String(x),pk,x=>new Set(['/media/item-one.jpg']
    .filter(()=>Boolean(x?.display_url))),()=>{},
  x=>Boolean(x?.video_url),x=>x?.video_url||'',x=>x?.display_url||'',
  x=>new URL(String(x||'')).pathname,cleanUser);
assert.deepEqual(await resolver({kind:'story-viewer',username}),
  {pk:'999991',display_url:key,user:reel.user});
assert.equal(outgoing,0,'even after media resolution no self-made GraphQL on SOLO');

// Independent implementation shows both reel.user and reel.owner shapes.
// Test the actual production capture and selection functions, not a mock fix.
{
  net.storyNativeByUsername.clear();
  const nativeOwnerOnly=structuredClone(payload);
  const ownerReel=nativeOwnerOnly.data.xdt_api__v1__feed__reels_media.reels_media[0];
  ownerReel.owner=ownerReel.user;
  delete ownerReel.user;
  assert.equal(capture(nativeOwnerOnly,meta),true,'owner-only native reel must be accepted');
  assert.deepEqual(await resolver({kind:'story-viewer',username}),
    {pk:'999991',display_url:key,user:reel.user},
    'exact owner alias remains correctly attributed');
  assert.equal(outgoing,0,'owner-alias variant never sends an extra GraphQL request');
  net.storyNativeByUsername.clear();
}
function scenario(label,mutate){
  net.storyNativeByUsername.clear();
  location.href='https://www.instagram.com/stories/'+username+'/';
  state.apiUnhealthy=false;state.rateLimited=false;state.feedbackRequired=false;
  const d=structuredClone(payload),m=structuredClone(meta);
  mutate(d,m);
  assert.equal(capture(d,m),false,label);
  assert.equal(verify(username),null,label+' must not leave authorization');
}
assert.equal(capture(payload,{...meta,friendly:'NativeRenamedStoryQuery'}),true,
  'renamed GraphQL accepted ONLY via exact response root, owner and request ID');
net.storyNativeByUsername.clear();
scenario('wrong native response shape',d=>delete d.data.xdt_api__v1__feed__reels_media);
scenario('wrong request owner',(_d,m)=>m.variables.reel_ids_arr=['888888']);
scenario('extra requested profile',(_d,m)=>m.variables.reel_ids_arr.push('888888'));
scenario('actual reel owner conflicts',d=>d.data.xdt_api__v1__feed__reels_media.reels_media[0].user.id='444444');
scenario('reel.owner conflicts with reel.user',d=>{
  d.data.xdt_api__v1__feed__reels_media.reels_media[0].owner=
    {id:ownerId,username:'foreign'};
});
scenario('reel.owner ID conflicts despite correct username',d=>{
  d.data.xdt_api__v1__feed__reels_media.reels_media[0].owner=
    {id:'123456789',username};
});
scenario('child media owner differs from reel owner',d=>{
  d.data.xdt_api__v1__feed__reels_media.reels_media[0].items[0].user=
    {id:ownerId,username:'foreign'};
});
scenario('child owner ID conflicts with requested reel',d=>{
  d.data.xdt_api__v1__feed__reels_media.reels_media[0].items[0].owner=
    {id:'88888888',username};
});
scenario('viewer username mismatch',d=>d.data.xdt_api__v1__feed__reels_media.reels_media[0].user.username='someoneelse');
scenario('missing username',d=>delete d.data.xdt_api__v1__feed__reels_media.reels_media[0].user.username);
scenario('extra reel',d=>d.data.xdt_api__v1__feed__reels_media.reels_media.push(structuredClone(reel)));
scenario('no items',d=>d.data.xdt_api__v1__feed__reels_media.reels_media[0].items=[]);
scenario('no item ID',d=>delete d.data.xdt_api__v1__feed__reels_media.reels_media[0].items[0].pk);
scenario('item missing asset URL',d=>delete d.data.xdt_api__v1__feed__reels_media.reels_media[0].items[0].display_url);
scenario('partial server errors',d=>d.errors=[{message:'missing_required_variable_value'}]);
scenario('wrong response shape',d=>{delete d.data.xdt_api__v1__feed__reels_media});
scenario('duplicate IDs',d=>{
  d.data.xdt_api__v1__feed__reels_media.reels_media[0].items.push(structuredClone(one));
});
net.storyNativeByUsername.clear();
await assert.rejects(fetchWebStoryReel(ownerId,false,'SINGLE STORY viewer'),/aucune requête/);
assert.equal(outgoing,0,'cache miss must also send ZERO GraphQL requests');
await assert.rejects(resolver({kind:'story-viewer',username}),/aucune requête/);
assert.equal(outgoing,0,'missing native data must fail before any new request');
assert.equal(capture(payload,meta),true);
const rec=net.storyNativeByUsername.get(username);
rec.capturedAt=Date.now()-120001;
assert.equal(verify(username),null,'stale Story response blocked');
rec.capturedAt=Date.now()+10000;
assert.equal(verify(username),null,'future timestamp blocked');
rec.capturedAt=Date.now();
location.href='https://www.instagram.com/stories/other/';
assert.equal(verify(username),null,'route change invalidates native cache');
location.href='https://www.instagram.com/stories/'+username+'/';
state.rateLimited=true;
assert.equal(verify(username),null,'429 circuit invalidates native cache');
state.rateLimited=false;
state.apiUnhealthy=true;
assert.equal(verify(username),null,'API unhealthy circuit invalidates native cache');
state.apiUnhealthy=false;
state.feedbackRequired=true;
assert.equal(verify(username),null,'feedback circuit invalidates native cache');
assert.equal(outgoing,0);
assert.match(src, /STORY_REEL_NAMES\.has\(m\.friendly\)[\s\S]*captureNativeStoryReel\(data, m\)/,
  'native FETCH path must capture Story response');
assert.match(src, /STORY_REEL_NAMES\.has\(meta\.friendly\)[\s\S]*captureNativeStoryReel\(data, meta\)/,
  'native XHR path must capture Story response');
assert.match(src, /label === 'SINGLE STORY viewer'/,
  'only SOLO path must use native cache; do not silently alter main scan/Highlights');
assert.equal(src.match(/@version\s+([0-9.]+)/)?.[1],'1.5.120');
console.log('PASS: passive Story SOLO with 0 GraphQL replay; 17 mismatches + owner-only native proof + stale/route/challenge fail closed');
