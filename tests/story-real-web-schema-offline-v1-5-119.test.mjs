import fs from 'node:fs';
import assert from 'node:assert/strict';

/*
 * Browser-native Story response SHAPE grounded in a public, independently
 * documented example (not an Instagram request and not a user's private HAR):
 * https://hikerapi.com/docs/api-reference/gql/  /gql/user/stories
 * https://github.com/CesareilGiulio/story-viewers-for-instagram/blob/main/tools/ENDPOINTS.md
 * All IDs, usernames and asset URLs below are synthetic/anonymized.
 */
const source = fs.readFileSync(new URL('../JKL_Instagram_Backup.user.js', import.meta.url),'utf8');
function prod(name, extra=[]) {
  const pat = new RegExp('    (?:async )?function '+name+'\\(');
  const match=pat.exec(source);
  assert.ok(match,'missing production function '+name);
  const end=source.indexOf('\n    }\n',match.index);
  assert.ok(end>=0,'unterminated function '+name);
  return new Function(...extra,source.slice(match.index,end+7)+'\nreturn '+name+';');
}
const userId='12345001',username='fixtureviewer';
const location={origin:'https://www.instagram.com',
  href:'https://www.instagram.com/stories/'+username+'/'};
const route=v=>{
  const u=new URL(String(v||''),location.origin);
  const m=u.pathname.match(/^\/stories\/([A-Za-z0-9._]{1,30})\/?$/);
  return m?{kind:'story-viewer',username:m[1]}:null;
};
const state={username,userId,apiUnhealthy:false,feedbackRequired:false,rateLimited:false};
const net={storyNativeByUsername:new Map()};
const cleanUser=x=>String(x||'').replace(/[^A-Za-z0-9._]/g,'');
const normalizePk=prod('normalizePk')();
const bestImage=prod('bestImage')();
const bestVideo=prod('bestVideo')();
const isVideo=prod('isVideo')();
const storyAssetKey=prod('storyAssetKey')();
const storyItemAssetKeys=prod('storyItemAssetKeys',
  ['storyAssetKey','bestVideo','bestImage'])(storyAssetKey,bestVideo,bestImage);
const storyReelRoot=prod('storyReelRoot',['STORY_REEL_ROOT_KEY'])(
  'xdt_api__v1__feed__reels_media'
);
const candidate=prod('nativeStoryRequestCandidate')();
const capture=prod('captureNativeStoryReel',[
  'nativeStoryRequestCandidate','storyActiveRouteInfo','storyReelRoot','state',
  'location','hiId','cleanUser','normalizePk','storyItemAssetKeys','net',
  'isVideo','bestVideo','bestImage','storyAssetKey','currentProfile'
])(candidate,route,storyReelRoot,state,
  location,x=>String(x||'').replace(/^highlight:/,''),cleanUser,normalizePk,
  storyItemAssetKeys,net,isVideo,bestVideo,bestImage,storyAssetKey,()=>'' );
const verify=prod('verifiedNativeStoryForViewer',[
  'cleanUser','storyActiveRouteInfo','location','net','state'
])(cleanUser,route,location,net,state);

const mediaUrl='https://scontent.cdninstagram.com/v/t51.2885-15/photo-one.jpg?token=redacted';
const videoUrl='https://scontent.cdninstagram.com/v/t50.2886-16/video-two.mp4?token=redacted';
const owner={pk:userId,id:userId,username};
const photo={
  id:'900001001_'+userId,pk:'900001001',media_type:1,
  image_versions2:{candidates:[{url:mediaUrl,width:1080,height:1920}]},
  user:{pk:userId,id:userId},
  product_type:'story',
};
const video={
  id:'900001002_'+userId,pk:'900001002',media_type:2,
  video_versions:[{type:101,url:videoUrl}], // public Web schema can have no sizes
  image_versions2:{candidates:[{url:'https://scontent.cdninstagram.com/v/video-poster.jpg'}]},
  user:{pk:userId,id:userId},
  product_type:'story',
};
const nativePayload={data:{xdt_api__v1__feed__reels_media:{
  reels_media:[{id:userId,reel_type:'user_reel',items:[photo,video],user:owner}]
}}};
const meta={friendly:'PolarisStoriesV3ReelPageStandaloneQuery',
  variables:{reel_ids_arr:[userId]}};
assert.equal(bestImage(photo),mediaUrl,'actual bestImage handles image_versions2.candidates');
assert.equal(bestVideo(video),videoUrl,'actual bestVideo handles Web video_versions without sizes');
assert.equal(isVideo(video),true);
assert.equal(storyItemAssetKeys(photo).has(storyAssetKey(mediaUrl)),true);
assert.equal(capture(nativePayload,meta),true,'realistic Web native JSON is acceptable');
assert.equal(verify(username)?.userId,userId);

let nativeCalls=0,unexpectedNetwork=0;
const fetchWebStoryReel=prod('fetchWebStoryReel',[
  'storyActiveRouteInfo','verifiedNativeStoryForViewer','location','net',
  'APP','webRelayGql','storyReelsFromPayload','STORY_REEL_ROOT_KEY'
])(route,verify,location,net,{STORY_REEL_FALLBACK_DOC:''},
  async()=>{unexpectedNetwork++;throw Error('UNEXPECTED GRAPHQL');},
  ()=>{nativeCalls++;return null;},'xdt_api__v1__feed__reels_media');
const window={innerWidth:1350,innerHeight:900};
const rect=()=>({left:460,top:100,right:890,bottom:840,width:430,height:740});
let shown=mediaUrl;
const document={querySelectorAll:()=>[{
  tagName:'IMG',currentSrc:shown,src:shown,
  closest:()=>null,getBoundingClientRect:rect
}]};
const storyVisibleAssetKey=prod('storyVisibleAssetKey',
  ['window','document','storyAssetKey'])(window,document,storyAssetKey);
const resolveStoryViewerItem=prod('resolveStoryViewerItem',[
  'storyActiveRouteInfo','location','storyVisibleAssetKey',
  'verifiedNativeStoryForViewer','verifiedBootstrapStoryForViewer','state','fetchWebStoryReel','hiId',
  'normalizePk','storyItemAssetKeys','log','isVideo','bestVideo','bestImage',
  'storyAssetKey','cleanUser'
 ])(route,location,storyVisibleAssetKey,verify,()=>null,state,fetchWebStoryReel,x=>String(x),
  normalizePk,storyItemAssetKeys,()=>{},isVideo,bestVideo,bestImage,storyAssetKey,cleanUser);
let selected=await resolveStoryViewerItem({kind:'story-viewer',username});
assert.equal(normalizePk(selected),'900001001');
assert.equal(selected.user.username,username,'selected image must retain verified reel owner');
assert.equal(unexpectedNetwork,0);
shown=videoUrl;
selected=await resolveStoryViewerItem({kind:'story-viewer',username});
assert.equal(normalizePk(selected),'900001002','video selection from same Web native response');
assert.equal(bestVideo(selected),videoUrl);
assert.equal(unexpectedNetwork,0,'neither visible slide triggers synthetic GraphQL');

const standaloneUnits=prod('standaloneUnits',[
  'normalizePk','rootKind','cleanUser','currentProfile','state','isVideo',
  'bestVideo','bestImage','standaloneFilename'
])(normalizePk,(_x,forced)=>forced,cleanUser,()=>'',state,isVideo,
  bestVideo,bestImage,(_user,_kind,_time,id,ext)=>id+'.'+ext);
assert.equal(standaloneUnits(selected,'STORY','900001002')[0].ext,'mp4');
shown=mediaUrl;
assert.equal(standaloneUnits(await resolveStoryViewerItem({kind:'story-viewer',username}),
  'STORY','900001001')[0].ext,'jpg');
assert.equal(unexpectedNetwork,0,'zero injected Instagram requests');

shown='https://scontent.cdninstagram.com/foreign/image.jpg';
await assert.rejects(resolveStoryViewerItem({kind:'story-viewer',username}),
  /non prouvée/,'unknown displayed media never downloads anything');

// Firefox may supply a blob: playback URL for a Story VIDEO. The native
// HTTPS poster, not the opaque blob identity, must prove the selected reel.
const poster='https://scontent.cdninstagram.com/v/video-poster.jpg';
document.querySelectorAll=()=>[
  {tagName:'VIDEO',currentSrc:'blob:https://www.instagram.com/abcdef',
    poster,closest:()=>null,getBoundingClientRect:rect},
  {tagName:'IMG',currentSrc:mediaUrl,src:mediaUrl,closest:()=>null,
    getBoundingClientRect:()=>({left:500,top:200,right:820,bottom:690,
      width:320,height:490})}
];
assert.equal(storyVisibleAssetKey(),storyAssetKey(poster),
  'the visible blob-backed video must use its own exact CDN poster, not a background image');
selected=await resolveStoryViewerItem({kind:'story-viewer',username});
assert.equal(normalizePk(selected),'900001002',
  'poster uniquely identifies the actual playing video');
assert.equal(unexpectedNetwork,0);

document.querySelectorAll=()=>[
  {tagName:'VIDEO',currentSrc:'blob:https://www.instagram.com/abcdef',
    poster:'',closest:()=>null,getBoundingClientRect:rect},
  {tagName:'IMG',currentSrc:mediaUrl,src:mediaUrl,closest:()=>null,
    getBoundingClientRect:()=>({left:500,top:200,right:820,bottom:690,
      width:320,height:490})}
];
assert.equal(storyVisibleAssetKey(),'',
  'an opaque video without a verified poster must not borrow a background image');
await assert.rejects(resolveStoryViewerItem({kind:'story-viewer',username}),
  /non prouvée/,'opaque video with no poster fails closed');
assert.equal(unexpectedNetwork,0);
console.log('PASS actual production native Story parser, image_versions2 / video_versions (no dimensions), visible selection and safe refusal, zero requests');
