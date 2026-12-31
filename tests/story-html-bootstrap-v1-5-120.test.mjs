import fs from 'node:fs';
import assert from 'node:assert/strict';

/* First-party *already loaded* Story HTML JSON, verified entirely OFFLINE.
 * Fixture shape independently described by yt-dlp issue #17918 (Oct 2026).
 * Accounts/IDs/CDN paths are 100% synthetic and no Instagram request occurs.
 */
const src=fs.readFileSync(new URL('../JKL_Instagram_Backup.user.js',import.meta.url),'utf8');
function prod(name,deps=[]) {
  const match=src.match(new RegExp('    (?:async )?function '+name+'\\('));
  assert.ok(match,'missing real production function '+name);
  const end=src.indexOf('\n    }\n',match.index);
  assert.ok(end>=0,'unterminated function '+name);
  return new Function(...deps,src.slice(match.index,end+7)+'\nreturn '+name+';');
}
const uid='10000000001',username='fixtureprofile',
  photoId='90000000001',videoId='90000000002';
const photoUrl='https://scontent.cdninstagram.com/v/photo.jpg?token=redacted',
  posterUrl='https://scontent.cdninstagram.com/v/poster.jpg?token=redacted',
  videoUrl='https://scontent.cdninstagram.com/v/video.mp4?token=redacted';
const location={origin:'https://www.instagram.com',
  href:'https://www.instagram.com/stories/'+username+'/'+photoId+'/'};
const cleanUser=x=>String(x||'').replace(/[^A-Za-z0-9._]/g,'');
const info=prod('storyPermalinkInfo',['location','cleanUser'])(location,cleanUser),
  viewer=prod('storyViewerRouteInfo',['location','cleanUser'])(location,cleanUser),
  route=prod('storyActiveRouteInfo',['storyPermalinkInfo','storyViewerRouteInfo'])(info,viewer);
const state={username:'',userId:'',apiUnhealthy:false,
  rateLimited:false,feedbackRequired:false};
const normalizePk=prod('normalizePk')(),isVideo=prod('isVideo')(),
  bestImage=prod('bestImage')(),bestVideo=prod('bestVideo')(),
  storyAssetKey=prod('storyAssetKey')();
const storyItemAssetKeys=prod('storyItemAssetKeys',['storyAssetKey','bestVideo','bestImage'])(
  storyAssetKey,bestVideo,bestImage);
const photo={pk:photoId,media_type:1,taken_at:1786000012,
  user:{pk:uid},
  image_versions2:{candidates:[{url:photoUrl,width:1080,height:1920}]}};
const video={pk:videoId,media_type:2,taken_at:1786000019,
  user:{pk:uid},
  image_versions2:{candidates:[{url:posterUrl,width:1080,height:1920}]},
  video_versions:[{type:101,url:videoUrl}]};
const reel={id:uid,user:{id:uid,pk:uid,username},items:[photo,video]};
const jsonWrap={__bbox:{result:{data:{
  xdt_api__v1__feed__reels_media:{reels_media:[reel]}
}}}};
const bootstrapScript='window.__bbox = '+JSON.stringify(jsonWrap)+';';
let scripts=[{textContent:bootstrapScript}];
const document={querySelectorAll:sel=>{
  assert.equal(sel,'script','bootstrap parser reads only page inline scripts');
  return scripts;
}};
const after=prod('storyBootstrapObjectAfterKey')();
const bootstrap=prod('verifiedBootstrapStoryForViewer',[
  'storyActiveRouteInfo','location','cleanUser','state','document',
  'storyBootstrapObjectAfterKey','hiId','normalizePk','isVideo',
  'bestVideo','bestImage','storyAssetKey','storyItemAssetKeys'
])(route,location,cleanUser,state,document,after,
  x=>String(x||'').replace(/^highlight:/,''),normalizePk,isVideo,
  bestVideo,bestImage,storyAssetKey,storyItemAssetKeys);

const positiveDiag={};
assert.equal(bootstrap(username,photoId,storyAssetKey(photoUrl),positiveDiag)?.source,
  'HTML_BOOTSTRAP_VISIBLE_ONLY','same owner + exact visible photo accepted');
assert.deepEqual(positiveDiag,{
  scripts:1,markers:1,structuredReels:1,
  ownerMatches:1,idMatches:1,visibleMatches:1,permalinkMatches:0,distinctMatches:1,
},'only bounded counts, no URL or identity in local diagnostic');
assert.doesNotMatch(JSON.stringify(positiveDiag),/fixtureprofile|scontent|90000000001|token/);
location.href='https://www.instagram.com/stories/'+username+'/'+videoId+'/';
assert.equal(bootstrap(username,videoId,storyAssetKey(posterUrl))
  ?.reels[0].items[0].pk,videoId,
  'a blob-backed video can use the native HTML poster to prove the MP4 identity');
assert.equal(bootstrap(username,videoId,storyAssetKey(videoUrl))
  ?.reels[0].items[0].pk,videoId,
  'direct video URL is another exact match');
location.href='https://www.instagram.com/stories/'+username+'/'+photoId+'/';
assert.equal(bootstrap('foreign',photoId,storyAssetKey(photoUrl)),null);
assert.equal(bootstrap(username,'90000000003',storyAssetKey(photoUrl)),null);
const wrongAssetDiag={};
assert.equal(bootstrap(username,photoId,storyAssetKey(posterUrl),wrongAssetDiag),null,
  'poster from another media cannot authorize a photo');
assert.equal(wrongAssetDiag.ownerMatches,1);
assert.equal(wrongAssetDiag.idMatches,1);
assert.equal(wrongAssetDiag.visibleMatches,0);
assert.equal(wrongAssetDiag.distinctMatches,0);
assert.equal(wrongAssetDiag.markers,1);
const directIdDiag={};
assert.equal(bootstrap(username,photoId,'',directIdDiag)?.reels[0].items[0].pk,photoId,
  'numeric permalink + exact authenticated HTML item must work even with NO DOM CDN asset');
assert.equal(directIdDiag.scripts,1,
  'real diagnostic must inspect inline HTML when visible=0 on numeric Story');
assert.equal(directIdDiag.idMatches,1);
assert.equal(directIdDiag.permalinkMatches,1);
assert.equal(directIdDiag.visibleMatches,0);
// Username-only URLs have no media ID: never adopt HTML without visual proof.
location.href='https://www.instagram.com/stories/'+username+'/';
const usernameDiag={};
assert.equal(bootstrap(username,'','',usernameDiag),null,
  'username-only viewer still refuses without exact visible asset');
assert.equal(usernameDiag.scripts,0);
location.href='https://www.instagram.com/stories/'+username+'/'+photoId+'/';
assert.equal(bootstrap(username,'', ''),null,
  'numeric route without a matching expected ID never authorizes a file');

const target={kind:'story',username,mediaId:photoId};
const visible={key:storyAssetKey(photoUrl)};
let netCalls=0;
const resolve=prod('resolveStoryViewerItem',[
  'storyActiveRouteInfo','location','storyVisibleAssetKey',
  'verifiedNativeStoryForViewer','verifiedBootstrapStoryForViewer',
  'state','fetchWebStoryReel','hiId','normalizePk','storyItemAssetKeys',
  'log','isVideo','bestVideo','bestImage','storyAssetKey','cleanUser'
])(route,location,()=>visible.key,()=>null,bootstrap,state,
  async()=>{netCalls++;throw Error('UNEXPECTED GraphQL');},
  x=>String(x),normalizePk,storyItemAssetKeys,()=>{},
  isVideo,bestVideo,bestImage,storyAssetKey,cleanUser);
const selectedPhoto=await resolve(target);
assert.equal(normalizePk(selectedPhoto),photoId);
assert.equal(selectedPhoto.user.username,username);
assert.equal(netCalls,0,'no API or GraphQL request for HTML bootstrap');

const units=prod('standaloneUnits',[
  'normalizePk','rootKind','cleanUser','currentProfile','state','isVideo',
  'bestVideo','bestImage','standaloneFilename'
])(normalizePk,(_x,t)=>t,cleanUser,()=>'',state,isVideo,
  bestVideo,bestImage,(_u,_type,_timestamp,id,ext)=>id+'.'+ext);
assert.equal(units(selectedPhoto,'STORY',photoId)[0].ext,'jpg');
location.href='https://www.instagram.com/stories/'+username+'/'+videoId+'/';
visible.key=storyAssetKey(posterUrl);
const selectedVideo=await resolve({...target,mediaId:videoId});
assert.equal(normalizePk(selectedVideo),videoId);
assert.equal(bestVideo(selectedVideo),videoUrl,'actual MP4 recovered for a blob-backed video poster');
assert.equal(units(selectedVideo,'STORY',videoId)[0].ext,'mp4');
assert.equal(netCalls,0);

scripts=[{textContent:bootstrapScript},{textContent:bootstrapScript}];
assert.equal(bootstrap(username,videoId,visible.key)?.userId,uid,
  'two identical inline copies are deduplicated');
const copy=structuredClone(jsonWrap);
copy.__bbox.result.data.xdt_api__v1__feed__reels_media.reels_media[0]
  .items[1].video_versions[0].url=
    'https://scontent.cdninstagram.com/v/other-video.mp4';
scripts.push({textContent:'window.__bbox = '+JSON.stringify(copy)+';'});
assert.equal(bootstrap(username,videoId,visible.key),null,
  'two different CDN URLs for same rendered media are ambiguous, reject');
scripts=[{textContent:bootstrapScript}];

// An arbitrary URL on instagram.com is NOT a downloadable Story CDN
// resource. In particular, the pre-existing storyAssetKey() accepts
// instagram.com for display-equivalence checks; the new HTML permalink
// admission must use the stricter actual CDN-host proof.
const wrongHost=structuredClone(jsonWrap);
wrongHost.__bbox.result.data.xdt_api__v1__feed__reels_media.reels_media[0]
  .items[1].video_versions[0].url=
    'https://www.instagram.com/api/v1/feed/reels_media/video.mp4';
scripts=[{textContent:'window.__bbox = '+JSON.stringify(wrongHost)+';'}];
assert.equal(bootstrap(username,videoId,'') ,null,
  'a same-owner numeric Story must reject a non-CDN instagram.com API URL');
wrongHost.__bbox.result.data.xdt_api__v1__feed__reels_media.reels_media[0]
  .items[1].video_versions[0].url=
    'https://cdninstagram.com.evil.example/v/video.mp4';
scripts=[{textContent:'window.__bbox = '+JSON.stringify(wrongHost)+';'}];
assert.equal(bootstrap(username,videoId,''),null,
  'lookalike CDN suffix is not trusted');
scripts=[{textContent:bootstrapScript}];
const bad=structuredClone(jsonWrap);
bad.__bbox.result.data.xdt_api__v1__feed__reels_media.reels_media[0].user.username='someoneelse';
scripts=[{textContent:JSON.stringify(bad)}];
assert.equal(bootstrap(username,videoId,visible.key),null,
  'wrong owner username rejected');
bad.__bbox.result.data.xdt_api__v1__feed__reels_media.reels_media[0].user.username=username;
bad.__bbox.result.data.xdt_api__v1__feed__reels_media.reels_media[0].user.pk='9999999999';
scripts=[{textContent:JSON.stringify(bad)}];
assert.equal(bootstrap(username,videoId,visible.key),null,
  'wrong owner id rejected');
scripts=[{textContent:'window.__bbox={"xdt_api__v1__feed__reels_media":{"reels_media":[{{INVALID}}]}};'}];
assert.equal(bootstrap(username,videoId,visible.key),null,
  'malformed HTML bootstrap must not be executed or accepted');
scripts=[{textContent:'x'.repeat(3500001)+bootstrapScript}];
assert.equal(bootstrap(username,videoId,visible.key),null,'oversized inline script ignored');
scripts=[{textContent:bootstrapScript}];
state.feedbackRequired=true;
assert.equal(bootstrap(username,videoId,visible.key),null,'feedback circuit remains fail closed');
state.feedbackRequired=false;
state.userId='999999';
state.username=username;
assert.equal(bootstrap(username,videoId,visible.key),null,
  'verified profile state with different user ID cannot be overridden by HTML');
state.userId='';state.username='';
assert.match(src,/@version\s+1\.5\.121/);
console.log('PASS actual HTML bootstrap Story parser and resolver: same-page photo JPG and blob-video MP4, no network, strong owner/route/visibility, 13+ negative/ambiguity cases');
