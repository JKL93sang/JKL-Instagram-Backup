import fs from 'node:fs';
import assert from 'node:assert/strict';

const src=fs.readFileSync(new URL('../JKL_Instagram_Backup.user.js',import.meta.url),'utf8');
function prod(name, deps=[]) {
  const match=src.match(new RegExp('    (?:async )?function '+name+'\\('));
  assert.ok(match,'missing production function '+name);
  const end=src.indexOf('\n    }\n',match.index);
  assert.ok(end>=0,'unterminated function '+name);
  return new Function(...deps,src.slice(match.index,end+7)+'\nreturn '+name+';');
}
const uid='123000001',username='fictionaluser',hid='987650001';
const state={
  userId:uid,username,apiUnhealthy:false,feedbackRequired:false,
  rateLimited:false,cancelled:false,coverage:{story:false,highlights:false}
};
const net={
  storyNativeByUsername:new Map(),
  storyNativeHighlightById:new Map(),
  highlightTrayData:null,highlightTrayUserId:uid
};
const cleanUser=x=>String(x||'').replace(/[^A-Za-z0-9._]/g,'');
const normalizePk=prod('normalizePk')();
const bestImage=prod('bestImage')(),bestVideo=prod('bestVideo')(),isVideo=prod('isVideo')();
const storyAssetKey=prod('storyAssetKey')();
const storyReelRoot=prod('storyReelRoot',['STORY_REEL_ROOT_KEY'])(
  'xdt_api__v1__feed__reels_media'
);
const names=new Set(['PolarisStoriesV3ReelPageStandaloneQuery']);
const hiId=x=>String(x||'').replace(/^highlight:/,'');
const candidate=prod('nativeStoryRequestCandidate')();
const capture=prod('captureNativeHighlightReel',[
  'nativeStoryRequestCandidate','state','cleanUser','hiId','storyReelRoot',
  'normalizePk','isVideo','bestVideo','bestImage','storyAssetKey','net'
])(candidate,state,cleanUser,hiId,storyReelRoot,normalizePk,
  isVideo,bestVideo,bestImage,storyAssetKey,net);
const verify=prod('verifiedNativeStoryForScan',[
  'cleanUser','state','hiId','net'
])(cleanUser,state,hiId,net);
const reel={id:'highlight:'+hid,user:{pk:uid,username},
  items:[{
    pk:'800001001',media_type:1,user:{pk:uid},
    image_versions2:{candidates:[{
      url:'https://scontent.cdninstagram.com/v/stories/fictional.jpg',
      width:1080,height:1920,
    }]}
  }]
};
const response={data:{xdt_api__v1__feed__reels_media:{reels_media:[reel]}}};
const meta={friendly:'PolarisStoriesV3ReelPageStandaloneQuery',
  variables:{reel_ids_arr:['highlight:'+hid]}};
assert.equal(capture(response,meta),true,'same-account native Highlight is cached');
assert.equal(verify('highlight:'+hid,true)?.[0]?.id,'highlight:'+hid);
const fresh=net.storyNativeHighlightById.get(hid);
fresh.capturedAt=Date.now()-120001;
assert.equal(verify('highlight:'+hid,true),null,'expired highlight is rejected');
fresh.capturedAt=Date.now();

function scenario(label,mutate){
  net.storyNativeHighlightById.clear();
  const data=structuredClone(response),m=structuredClone(meta);
  mutate(data,m);
  assert.equal(capture(data,m),false,label);
  assert.equal(net.storyNativeHighlightById.size,0,
    label+' must not authorize a Highlight');
}
assert.equal(capture(response,{...meta,friendly:'RenamedFirstPartyHighlight'}),true,
  'native Highlight root + exact owner/ID may survive GraphQL operation rename');
net.storyNativeHighlightById.clear();
scenario('missing native Highlight root',d=>delete d.data.xdt_api__v1__feed__reels_media);
scenario('wrong highlight request',(_d,m)=>m.variables.reel_ids_arr=['highlight:987650002']);
scenario('multiple highlight requests',(_d,m)=>m.variables.reel_ids_arr.push('highlight:987650002'));
scenario('numeric Story request not a Highlight',(_d,m)=>m.variables.reel_ids_arr=[uid]);
scenario('reel mismatch',d=>d.data.xdt_api__v1__feed__reels_media.reels_media[0].id='highlight:987650002');
scenario('wrong owner id',d=>d.data.xdt_api__v1__feed__reels_media.reels_media[0].user.pk='99999');
scenario('wrong owner name',d=>d.data.xdt_api__v1__feed__reels_media.reels_media[0].user.username='someoneelse');
scenario('child owner id mismatch',d=>d.data.xdt_api__v1__feed__reels_media.reels_media[0].items[0].user.pk='99999');
scenario('missing media URL',d=>delete d.data.xdt_api__v1__feed__reels_media.reels_media[0].items[0].image_versions2);
scenario('GraphQL errors',d=>d.errors=[{message:'missing_required_variable'}]);
scenario('empty items',d=>d.data.xdt_api__v1__feed__reels_media.reels_media[0].items=[]);
assert.equal(capture(response,meta),true);
assert.equal(verify('highlight:'+hid,true)?.length,1);
state.rateLimited=true;
assert.equal(verify('highlight:'+hid,true),null,'rate-limited evidence invalidated');
state.rateLimited=false;
state.feedbackRequired=true;
assert.equal(verify('highlight:'+hid,true),null,'feedback invalidates evidence');
state.feedbackRequired=false;

let relayCount=0;
const fetchWebStoryReel=prod('fetchWebStoryReel',[
  'storyActiveRouteInfo','verifiedNativeStoryForViewer','location',
  'verifiedNativeStoryForScan'
])(()=>null,()=>null,{href:'https://www.instagram.com/'},verify);
assert.equal((await fetchWebStoryReel('highlight:'+hid,true,'HIGHLIGHT Fixture'))[0].id,
  'highlight:'+hid,'native-only Highlight detail found');
assert.equal(relayCount,0,'no Relay request in verified Highlight flow');
await assert.rejects(fetchWebStoryReel('highlight:987650003',true,'HIGHLIGHT Unknown'),
  /couverture INCOMPLETE/);
await assert.rejects(fetchWebStoryReel(uid,false,'STORY'),/couverture INCOMPLETE/,
  'unknown ordinary Story must fail without synthetic GraphQL');

net.storyNativeByUsername.set(username,{
  username,userId:uid,reels:[{id:uid,user:{pk:uid,username},items:reel.items}],
  capturedAt:Date.now()
});
assert.equal((await fetchWebStoryReel(uid,false,'STORY'))[0].id,uid,
  'verified previously observed native ordinary Story is reusable');
net.storyNativeByUsername.clear();

const getHighlightTrayWeb=prod('getHighlightTrayWeb',['net','state'])(net,state);
await assert.rejects(getHighlightTrayWeb(),/couverture INCOMPLETE/,
  'missing tray must not construct an unverified GraphQL call');
net.highlightTrayData={data:'first-party-tray'};
net.highlightTraySeenAt=Date.now();
assert.deepEqual(await getHighlightTrayWeb(),
  {data:net.highlightTrayData,source:'native-cache'});
state.userId='9999999';
await assert.rejects(getHighlightTrayWeb(),/couverture INCOMPLETE/,
  'wrong profile cannot reuse a native tray');
state.userId=uid;
net.highlightTraySeenAt=Date.now()-120001;
await assert.rejects(getHighlightTrayWeb(),/couverture INCOMPLETE/,
  'stale native Highlight tray must not prove full collection');
net.highlightTraySeenAt=Date.now();
net.highlightTrayData={errors:[{message:'partial failure'}]};
await assert.rejects(getHighlightTrayWeb(),/couverture INCOMPLETE/,
  'error-bearing native Highlight tray must not prove full collection');

// Full scan functions preserve explicit INCOMPLETE rather than pretending
// no stories/highlights exist when their native proof is absent.
const labels=[];
const scanStory=prod('scanStory',[
  'log','status','state','fetchWebStoryReel','throwIfInstagramStop',
  'updateStats'
])((...args)=>labels.push(args),()=>{},state,fetchWebStoryReel,
  ()=>{},()=>{});
assert.equal(await scanStory(),false);
assert.equal(state.coverage.story,false);

net.highlightTrayData=null;
const scanHighlights=prod('scanHighlights',[
  'log','status','state','getHighlightTrayWeb','throwIfInstagramStop',
  'updateStats'
])((...args)=>labels.push(args),()=>{},state,getHighlightTrayWeb,
  ()=>{},()=>{});
assert.equal(await scanHighlights(),false);
assert.equal(state.coverage.highlights,false);
assert.equal(relayCount,0);
assert.doesNotMatch(src.slice(src.indexOf('    async function fetchWebStoryReel('),
  src.indexOf('    async function scanStory(')),/webRelayGql\s*\(/,
  'no manually constructed Story/Highlight GraphQL remains in shared reel fetch');
assert.doesNotMatch(src.slice(src.indexOf('    async function getHighlightTrayWeb('),
  src.indexOf('    async function scanHighlights(')),/webRelayGql\s*\(/,
  'no manually constructed Highlight tray GraphQL fallback remains');
console.log('PASS native-only Story/Highlight scan and tray, 11 strict negative cases, stale/rate-limited and NO Relay construction; no false coverage');
