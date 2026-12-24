// Profile records contain app preferences and saved items, never auth tokens or chat memory.
export const userProfileKey = id => `perkpath_user_${id}`;
export function readProfile(storage, user) {
 const parse = key => {try{return JSON.parse(storage.getItem(key)||'null');}catch{return null;}};
 const local = parse(userProfileKey(user.id)) || parse('pp-v2-user-'+user.id);
 const cloud = user.user_metadata?.perkpath_profile;
 const saved = cloud && (!local || (cloud.updatedAt||0) > (local.updatedAt||0)) ? cloud : local;
 if(saved) storage.setItem(userProfileKey(user.id),JSON.stringify(saved));
 return saved;
}
export function profileWriter(client, currentUser, onError) {
 let pending=null, timer=null, running=null;
 async function flush() {
  clearTimeout(timer);
  if(running) {await running;return flush();}
  if(!pending)return;
  const job=pending;pending=null;
  if(currentUser()?.id!==job.id)return;
  running=(async()=>{
   try {
    const {error}=await client.auth.updateUser({data:{perkpath_profile:job.profile,perkpath_onboarded:!!job.profile.hasCompletedSetup}});
    if(error)throw error;
   } catch(e) {onError(e);}
  })();
  await running;running=null;
  if(pending)return flush();
 }
 return {flush, save(id,profile){pending={id,profile:JSON.parse(JSON.stringify(profile))};clearTimeout(timer);timer=setTimeout(flush,500);}};
}
