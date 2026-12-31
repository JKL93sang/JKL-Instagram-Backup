import fs from 'node:fs';
import assert from 'node:assert/strict';

/* All URLs/identities synthetic. Executes ACTUAL production functions offline.
 * Route with numeric Story ID must not take the old media-info API path. */
const src=fs.readFileSync(new URL('../JKL_Instagram_Backup.user.js',import.meta.url),'utf8');
function prod(name,deps=[]) {
  const match=src.match(new RegExp('    (?:async )?function '+name+'\\('));
  assert.ok(match,'missing production function '+name);
  const end=src.indexOf('\n    }\n',match.index);
  assert.ok(end>=0,'unterminated function '+name);
  return new Function(...deps,src.slice(match.index,end+7)+'\nreturn '+name+';');
}
const username='fixture_owner',uid='1000000000';
const photoId='90000000001',videoId='90000000002';
const photoUrl='https://scontent.cdninstagram.com/v/a/photo01.jpg?token=redacted';
const videoUrl='https://scontent.cdninstagram.com/v/b/video01.mp4?token=redacted';
const location={origin:'https://www.instagram.com',
  href:'https://www.instagram.com/stories/'+username+'/'+photoId+'/'};
const cleanUser=x=>String(x||'').replace(/[^A-Za-z0-9._]/g,'');
const info=prod('storyPermalinkInfo',['location','cleanUser'])(location,cleanUser);
const viewer=prod('storyViewerRouteInfo',['location','cleanUser'])(location,cleanUser);
const active=prod('storyActiveRouteInfo',['storyPermalinkInfo','storyViewerRouteInfo'])(info,viewer);
assert.deepEqual(active(location.href),{
  kind:'story',route:'story',username,mediaId:photoId,shortcode:'',key:'story:'+photoId
});
assert.equal(active('https://www.instagram.com/stories/'+username+'/'+photoId+'/unrelated'),null,
 'trailing path must not be interpreted as the requested Story');
assert.equal(active('https://www.instagram.com/stories/highlights/'+photoId+'/'),null);
const state={username,userId:uid,rateLimited:false,apiUnhealthy:false,
  feedbackRequired:false,running:false,downloading:false};
const net={storyNativeByUsername:new Map()};
const names=new Set(['PolarisStoriesV3ReelPageStandaloneQuery']);
const normalizePk=prod('normalizePk')();
const bestImage=prod('bestImage')(),bestVideo=prod('bestVideo')(),isVideo=prod('isVideo')();
const storyAssetKey=prod('storyAssetKey')();
const storyItemAssetKeys=prod('storyItemAssetKeys',['storyAssetKey','bestVideo','bestImage'])(
  storyAssetKey,bestVideo,bestImage);
const storyReelRoot=prod('storyReelRoot',['STORY_REEL_ROOT_KEY'])(
 'xdt_api__v1__feed__reels_media'
);
const candidate=prod('nativeStoryRequestCandidate')();
const capture=prod('captureNativeStoryReel',[
  'nativeStoryRequestCandidate','storyActiveRouteInfo','storyReelRoot','state',
  'location','hiId','cleanUser','normalizePk','storyItemAssetKeys','net',
  'isVideo','bestVideo','bestImage','storyAssetKey','currentProfile'
])(candidate,active,storyReelRoot,state,location,x=>String(x),cleanUser,normalizePk,
  storyItemAssetKeys,net,isVideo,bestVideo,bestImage,storyAssetKey,()=>'' );
const verify=prod('verifiedNativeStoryForViewer',[
  'cleanUser','storyActiveRouteInfo','location','net','state'
])(cleanUser,active,location,net,state);
const photos=[
 {pk:photoId,media_type:1,image_versions2:{candidates:[{url:photoUrl}]}},
 {pk:videoId,media_type:2,
  video_versions:[{url:videoUrl}],
  image_versions2:{candidates:[{url:'https://scontent.cdninstagram.com/v/b/poster.jpg'}]}}
];
const native={data:{xdt_api__v1__feed__reels_media:{
  reels_media:[{id:uid,user:{id:uid,username},items:photos}]}}};
const meta={friendly:'PolarisStoriesV3ReelPageStandaloneQuery',
  variables:{reel_ids_arr:[uid]}};
assert.equal(capture(native,meta),true,'native Story responses must be observed on numeric story paths');
assert.equal(verify(username)?.userId,uid);

// Native first-party Story preloads on an already authenticated profile
// can be reused by its scanner, but NOT if account identity disagrees.
const profileCapture=prod('captureNativeStoryReel',[
  'nativeStoryRequestCandidate','storyActiveRouteInfo','storyReelRoot','state',
  'location','hiId','cleanUser','normalizePk','storyItemAssetKeys','net',
  'isVideo','bestVideo','bestImage','storyAssetKey','currentProfile'
])(candidate,active,storyReelRoot,state,location,x=>String(x),cleanUser,normalizePk,
  storyItemAssetKeys,net,isVideo,bestVideo,bestImage,storyAssetKey,()=>username);
location.href='https://www.instagram.com/'+username+'/';
net.storyNativeByUsername.clear();
assert.equal(profileCapture(native,meta),true,
  'same-account first-party PROFILE Story preload can be captured without any request');
net.storyNativeByUsername.clear();
state.userId='12345';
assert.equal(profileCapture(native,meta),false,
  'profile preload with mismatched user ID must be rejected');
assert.equal(net.storyNativeByUsername.size,0);
state.userId=uid;
location.href='https://www.instagram.com/stories/'+username+'/'+photoId+'/';
assert.equal(capture(native,meta),true,'after return to viewer, exact Story must still be captured');
let calls=0;
const fetchWebStoryReel=prod('fetchWebStoryReel',[
  'storyActiveRouteInfo','verifiedNativeStoryForViewer','location',
  'verifiedNativeStoryForScan'
])(active,verify,location,()=>{calls++;throw Error('wrong fallback')});
let visible=storyAssetKey(photoUrl),logged=[];
const resolver=prod('resolveStoryViewerItem',[
  'storyActiveRouteInfo','location','storyVisibleAssetKey',
  'verifiedNativeStoryForViewer','verifiedBootstrapStoryForViewer','state','fetchWebStoryReel','hiId',
  'normalizePk','storyItemAssetKeys','log','isVideo','bestVideo','bestImage',
  'storyAssetKey','cleanUser'
 ])(active,location,()=>visible,verify,()=>null,state,fetchWebStoryReel,x=>String(x),
  normalizePk,storyItemAssetKeys,(...x)=>logged.push(x),
  isVideo,bestVideo,bestImage,storyAssetKey,cleanUser);
const target={kind:'story',username,route:'story',mediaId:photoId,key:'story:'+photoId};
const photo=await resolver(target);
assert.equal(normalizePk(photo),photoId);
assert.equal(photo.user.username,username,'verified parent owner supplies missing child username');
assert.equal(calls,0,'no GraphQL/media-info replay on direct permalink');

// Regression from a real v1.5.120 failure: when Firefox exposes no DOM
// CDN URL but the EXACT numeric Story ID is present, authenticated native
// response + matching owner/item still identify the requested media.
visible='';
assert.equal(normalizePk(await resolver(target)),photoId,
  'numeric permalink + exact native owner+PK works without a DOM CDN asset');
assert.equal(calls,0);
location.href='https://www.instagram.com/stories/'+username+'/';
await assert.rejects(resolver({kind:'story-viewer',username}),/non prouvée/,
  'username-only viewer still requires a visible CDN asset');
location.href='https://www.instagram.com/stories/'+username+'/'+photoId+'/';

visible=storyAssetKey(videoUrl);
await assert.rejects(resolver(target),/non prouvée/,'URL Story ID conflicts with displayed video');
assert.equal(calls,0);
location.href='https://www.instagram.com/stories/'+username+'/'+videoId+'/';
await assert.rejects(resolver(target),/ne correspond/,'a stale button must not download another URL ID');
const videoTarget={...target,mediaId:videoId,key:'story:'+videoId};
const video=await resolver(videoTarget);
assert.equal(normalizePk(video),videoId);
assert.equal(bestVideo(video),videoUrl);
assert.equal(calls,0);
location.href='https://www.instagram.com/stories/'+username+'/'+photoId+'/';
visible=storyAssetKey(photoUrl);

const units=prod('standaloneUnits',[
  'normalizePk','rootKind','cleanUser','currentProfile','state','isVideo',
  'bestVideo','bestImage','standaloneFilename'
])(normalizePk,(_x,t)=>t,cleanUser,()=>'',state,isVideo,bestVideo,bestImage,
  (_u,_type,_timestamp,id,ext)=>id+'.'+ext);
const photoFiles=units(photo,'STORY',photoId);
assert.equal(photoFiles.length,1);
assert.equal(photoFiles[0].ext,'jpg');
const videoFiles=units(video,'STORY',videoId);
assert.equal(videoFiles[0].ext,'mp4');
let unwantedMediaInfo=0;
const downloaded=[];
const download=prod('downloadSingleTarget',[
  'state','singleDownloadState','status','log','fetchStandaloneMediaInfo',
  'resolveStoryViewerItem','normalizePk','standaloneUnits',
  'downloadStandaloneFile','sleep','APP','setTimeout'
])(state,{busy:new Set()},()=>{},()=>{},
  async()=>{unwantedMediaInfo++;throw Error('UNEXPECTED media-info API');},
  resolver,normalizePk,units,async file=>downloaded.push(file.id),
  async()=>{}, {DOWNLOAD_DELAY:0},()=>{});
await download(target);
assert.deepEqual(downloaded,[photoId],'direct permalink must use exact native item');
assert.equal(unwantedMediaInfo,0,'no additional media-info request on Story ID route');
assert.equal(calls,0);
visible=storyAssetKey(videoUrl);
await download(target);
assert.deepEqual(downloaded,[photoId],
 'ID/visible media mismatch must not start a second file transfer');
assert.equal(unwantedMediaInfo,0);
location.href='https://www.instagram.com/stories/'+username+'/'+videoId+'/';
await download(videoTarget);
assert.deepEqual(downloaded,[photoId,videoId]);
assert.equal(unwantedMediaInfo,0);

assert.match(src,/if \(resolved\.kind==='story-viewer' \|\| resolved\.kind==='story'\) \{\s*try \{\s*item=await resolveStoryViewerItem\(resolved\)/, 'both Story routes must still consult the strict native resolver first');
console.log('PASS direct numeric Story URL + username viewer unified; PHOTO/VIDEO exact ID & displayed asset, zero media-info/Relay, stale and mismatch fail closed');
