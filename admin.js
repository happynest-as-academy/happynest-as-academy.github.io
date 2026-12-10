import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, addDoc, getDocs, query, where, doc, setDoc, getDoc, serverTimestamp, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig, adminEmails } from './firebase-config.js';

const app=initializeApp(firebaseConfig), auth=getAuth(app), db=getFirestore(app);
const $=id=>document.getElementById(id), say=(id,msg)=>$(id).textContent=msg;
let matchedToken='';

$('login-btn').onclick=async()=>{try{await signInWithEmailAndPassword(auth,$('admin-email').value,$('admin-password').value);say('login-status','Signed in.');}catch(e){say('login-status',e.message);}};
$('logout-btn').onclick=()=>signOut(auth);
onAuthStateChanged(auth,async user=>{
  if(!user){$('login-panel').hidden=false;$('admin-app').hidden=true;return;}
  if(!adminEmails.map(x=>x.toLowerCase()).includes((user.email||'').toLowerCase())){await signOut(auth);say('login-status','This account is not on the admin allowlist.');return;}
  $('login-panel').hidden=true;$('admin-app').hidden=false;$('admin-welcome').textContent='Signed in as '+user.email;
  await loadCampaigns();await loadPromo();
});
$('notice-target').onchange=()=>{$('phone-lookup').hidden=$('notice-target').value!=='phone';$('token-result').hidden=true;matchedToken='';};
$('lookup-token').onclick=async()=>{try{
  const phone=$('target-phone').value.trim().replace(/[\s-]/g,'');
  if(!/^\+[1-9]\d{7,14}$/.test(phone))throw new Error('Enter the mobile number in international format, e.g. +919035160110.');
  const q=query(collection(db,'deviceRegistrations'),where('phoneNumber','==',phone));const snap=await getDocs(q);
  if(snap.empty){matchedToken='';$('token-result').hidden=false;$('token-result').textContent='No device is registered for this number.';return;}
  matchedToken=snap.docs[0].data().fcmToken;$('token-result').hidden=false;$('token-result').replaceChildren();
  const p=document.createElement('p');p.textContent='Device token found. Copy it and use Firebase Console → Messaging → Send test message.';
  const code=document.createElement('code');code.textContent=matchedToken;
  const b=document.createElement('button');b.type='button';b.textContent='Copy token';b.onclick=()=>navigator.clipboard.writeText(matchedToken);
  $('token-result').append(p,code,b);
}catch(e){say('campaign-status',e.message);}};
$('save-campaign').onclick=async()=>{try{
  const title=$('notice-title').value.trim(),body=$('notice-body').value.trim();if(!title||!body)throw new Error('Enter a title and message.');
  const target=$('notice-target').value;if(target==='phone'&&!matchedToken)throw new Error('Find a registered device token first.');
  await addDoc(collection(db,'notificationDrafts'),{title,body,url:$('notice-url').value.trim(),target,targetPhone:target==='phone'?$('target-phone').value.trim():null,targetToken:target==='phone'?matchedToken:null,createdAt:serverTimestamp(),createdBy:auth.currentUser.email,status:'draft'});
  say('campaign-status','Campaign draft saved. Open Firebase Console to send it.');await loadCampaigns();
}catch(e){say('campaign-status',e.message);}};
$('open-fcm').onclick=()=>window.open('https://console.firebase.google.com/project/_/messaging','_blank','noopener');
async function loadCampaigns(){const q=query(collection(db,'notificationDrafts'),orderBy('createdAt','desc'),limit(10));const s=await getDocs(q);$('campaign-list').replaceChildren();s.forEach(d=>{const p=d.data(),el=document.createElement('p');el.textContent=`${p.title} — ${p.target} — draft`;$('campaign-list').append(el);});}

// Flyer files stay in the GitHub Pages repository. Firestore stores only a URL and promotion metadata.
let selectedFlyer=null;
$('promo-file').addEventListener('change',()=>{
  const file=$('promo-file').files[0];selectedFlyer=file||null;
  if(!file){$('promo-preview').hidden=true;return;}
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){say('promo-status','Choose a JPG, PNG or WebP image.');$('promo-preview').hidden=true;return;}
  if(file.size>8*1024*1024){say('promo-status','Maximum flyer size is 8 MB. Optimise the image before using it.');$('promo-preview').hidden=true;return;}
  const localUrl=URL.createObjectURL(file);$('promo-preview-img').src=localUrl;$('promo-preview').hidden=false;
  $('promo-image-url').value='assets/promotions/'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
  say('promo-status','Preview only. Download the flyer and add it to your GitHub repository at '+$('promo-image-url').value+' before publishing.');
});
$('download-flyer').onclick=()=>{if(!selectedFlyer){say('promo-status','Choose a flyer image first.');return;}const a=document.createElement('a');a.href=URL.createObjectURL(selectedFlyer);a.download=selectedFlyer.name.replace(/[^a-zA-Z0-9._-]/g,'_');document.body.append(a);a.click();a.remove();};
$('preview-url').onclick=()=>{const url=$('promo-image-url').value.trim();if(!url){say('promo-status','Enter the image URL first.');return;}const img=$('promo-preview-img');img.src=url;$('promo-preview').hidden=false;};
$('publish-promo').onclick=async()=>{try{
  const imageUrl=$('promo-image-url').value.trim();if(!imageUrl)throw new Error('Enter the flyer URL.');
  if(/^data:|^blob:/i.test(imageUrl))throw new Error('Temporary/local image URLs cannot be published. Use a GitHub Pages asset URL or relative path.');
  if(/^https?:\/\//i.test(imageUrl)){const u=new URL(imageUrl);if(u.protocol!=='https:')throw new Error('Use HTTPS for external flyer URLs.');}
  else if(!/^(\/)?assets\/[a-zA-Z0-9_./-]+$/.test(imageUrl))throw new Error('Use a site-relative path under assets/, e.g. assets/promotions/admissions.jpg.');
  const start=$('promo-start').value?new Date($('promo-start').value):new Date(0);const end=$('promo-end').value?new Date($('promo-end').value):new Date('2999-12-31T23:59:59');if(end<=start)throw new Error('End date must be after start date.');
  await setDoc(doc(db,'siteContent','homepagePromotion'),{title:$('promo-title').value.trim(),imageUrl,imageAlt:$('promo-alt').value.trim(),buttonText:$('promo-button').value.trim(),buttonUrl:$('promo-url').value.trim(),startAt:start,endAt:end,active:$('promo-active').checked,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.email});
  say('promo-status','Promotion published. The homepage will update automatically. Confirm the flyer file is committed to GitHub at the URL above.');await loadPromo();
}catch(e){say('promo-status',e.message);}};
$('disable-promo').onclick=async()=>{try{await setDoc(doc(db,'siteContent','homepagePromotion'),{active:false,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.email},{merge:true});say('promo-status','Homepage popup disabled.');await loadPromo();}catch(e){say('promo-status',e.message);}};
async function loadPromo(){const s=await getDoc(doc(db,'siteContent','homepagePromotion'));if(!s.exists()){$('current-promo').textContent='No promotion has been created yet.';return;}const p=s.data();$('current-promo').textContent=(p.active?'Promotion marked active: ':'Promotion disabled: ')+(p.title||'Untitled')+' · '+(p.imageUrl||'No image URL');$('promo-image-url').value=p.imageUrl||'';$('promo-title').value=p.title||'';$('promo-alt').value=p.imageAlt||'';$('promo-button').value=p.buttonText||'';$('promo-url').value=p.buttonUrl||'';$('promo-active').checked=!!p.active;if(p.imageUrl){$('promo-preview-img').src=p.imageUrl;$('promo-preview').hidden=false;}}
