import {approvePendingProfile} from '../src/services/approvePendingProfile.mjs';
import assert from 'node:assert/strict';
import {initializeApp} from 'firebase/app';
import {getFirestore,connectFirestoreEmulator,doc,setDoc} from 'firebase/firestore';
import {getDatabase,connectDatabaseEmulator,ref,get,set,query,orderByChild,equalTo} from 'firebase/database';

const projectId = 'demo-timer';
const databaseURL = 'https://demo-timer-default-rtdb.firebaseio.com';
function address(key) {
  const [host,port] = process.env[key].split(':');
  assert.ok(['127.0.0.1','localhost'].includes(host) && Number(port));
  return [host,Number(port)];
}
const fs = address('FIRESTORE_EMULATOR_HOST');
const db = address('FIREBASE_DATABASE_EMULATOR_HOST');
function client(uid) {
  const app = initializeApp({projectId,databaseURL},uid);
  const options = uid==='anonymous'?{}:{mockUserToken:{sub:uid,email:uid+'@example.org'}};
  const store = getFirestore(app);
  const tree = getDatabase(app);
  connectFirestoreEmulator(store,...fs,options);
  connectDatabaseEmulator(tree,...db,options);
  return {profile:doc(store,'authorizedUsers',uid),tree};
}
const denied = promise => assert.rejects(promise,/permission|insufficient/i);
async function noRates(tree){
  await denied(get(ref(tree,'PriceTimeInterval')));
  await denied(get(ref(tree,'PriceTimeInterval/a')));
  await denied(set(ref(tree,'PriceTimeInterval/a'),{begin:'2026-01-01',price:12}));
}
async function test() {
  const {profile,tree} = client('alice');
  const pending = {createdAt:1,updatedAt:1,role:'user',isActive:false,email:'alice@example.org',createdBy:'alice'};
  await denied(setDoc(profile,{...pending,role:'admin',isActive:true}));
  await denied(setDoc(profile,pending));
  const self = ref(tree,'access/alice');
  await denied(set(self,{...pending,role:'admin',isActive:true}));
  await set(self,{...pending,pending:true});
  assert.equal((await get(self)).val().isActive,false);
  await denied(set(self,{...pending,isActive:true}));
  await denied(get(ref(tree,'access')));
  await noRates(client('anonymous').tree);
  await noRates(tree);
  const manager = client('manager').tree;
  const seed = await fetch('http://'+db.join(':')+'/access/manager.json?ns=demo-timer-default-rtdb',{
    method:'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify({...pending,role:'admin',isActive:true})
  });
  assert.ok(seed.ok);
  await denied(set(ref(manager,'access/manager'),null));
  await denied(setDoc(profile,{...pending,isActive:true}));
  await denied(set(ref(tree,'access/alice/role'),'admin'));
  const sessions = ref(tree,'sessions');
  const mine = query(sessions,orderByChild('userId'),equalTo('alice'));
  await denied(get(mine));
  await denied(set(ref(manager,'access/alice/isActive'),true));
  const aliceProfile = ref(manager,'access/alice');
  assert.equal(await approvePendingProfile(aliceProfile),true);
  assert.equal((await get(self)).val().pending,false);
  assert.equal(await approvePendingProfile(aliceProfile),false);
  assert.equal((await get(self)).val().role,'user');
  const entry = ref(tree,'sessions/a');
  const data = {arrivalDate:1,departureDate:60001,duration:{minutes:1},userId:'alice',userEmail:pending.email};
  await denied(set(entry,{...data,departureDate:0}));
  await set(entry,data);
  await denied(set(ref(manager,'sessions/bad'),{...data,userEmail:'autre@example.org'}));
  await set(ref(manager,'sessions/managed'),data);
  await denied(set(ref(manager,'sessions/managed'),{...data,userId:'manager'}));
  await set(ref(manager,'sessions/managed'),null);
  assert.ok((await get(mine)).exists());
  await denied(get(sessions));
  await denied(set(entry,{...data,userId:'bob'}));
  await noRates(tree);
  const bob = client('bob');
  await denied(set(ref(manager,'access/bob'),{...pending,email:'bob@example.org',isActive:true}));
  const identity=ref(bob.tree,'identities/bob');
  await denied(set(identity,'wrong@example.org'));
  await denied(set(ref(tree,'identities/bob'),'alice@example.org'));
  await set(identity,'bob@example.org');
  await denied(get(ref(tree,'identities/bob')));
  await denied(get(ref(manager,'identities')));
  assert.equal((await get(ref(manager,'identities/bob'))).val(),'bob@example.org');
  await denied(set(ref(manager,'access/bob'),{...pending,email:'other@example.org',isActive:true}));
  await set(ref(manager,'access/bob'),{...pending,email:'bob@example.org',isActive:true});
  await denied(set(ref(tree,'access/bob'),null));
  await denied(set(ref(manager,'access/bob/email'),'wrong@example.org'));
  await denied(get(ref(bob.tree,'sessions/a')));
  await denied(set(ref(bob.tree,'sessions/a'),null));
  await set(ref(manager,'access/bob/role'),'admin');
  assert.ok((await get(ref(bob.tree,'sessions'))).exists());
  await set(ref(bob.tree,'PriceTimeInterval/a'),{begin:new Date().toISOString(),price:5});
  assert.ok((await get(ref(manager,'PriceTimeInterval'))).exists());
  assert.equal(await approvePendingProfile(ref(manager,'access/bob')),false);
  assert.equal((await get(ref(manager,'access/bob/role'))).val(),'admin');

  await set(ref(manager,'access/bob/isActive'),false);
  await noRates(bob.tree);
  await set(ref(manager,'access/bob'),null);
  assert.equal((await get(ref(manager,'access/bob'))).exists(),false);
  await set(ref(manager,'access/alice/isActive'),false);
  assert.equal(await approvePendingProfile(aliceProfile),false);
  assert.equal((await get(self)).val().isActive,false);
  await denied(get(mine));
  await noRates(tree);
  await denied(get(ref(bob.tree,'sessions')));
  console.log('Permissions OK');
}
test().then(()=>process.exit(0),error=>{console.error(error);process.exit(1)});
