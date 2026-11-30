import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import { demoProfile, localDay, type Profile, type Meal, type Checkin, type Workout, type CoachMessage } from '@/lib/forma';
export type ModalKind='profile'|'checkin'|'meal'|null;
type Records={profile:Profile;meals:Meal[];checkins:Checkin[];workouts:Workout[];messages:CoachMessage[]};
type FormaContext=Records & {user:User|null;loading:boolean;demo:boolean;locked:boolean;authError:string;modal:ModalKind;setModal:(m:ModalKind)=>void;unlock:()=>void;lock:()=>void;retryAuth:()=>void;refresh:()=>Promise<void>;updateDemo:(patch:Partial<Records>)=>void};
const Context=createContext<FormaContext|null>(null);
function makePreview():Records {
 const days=Array.from({length:4},(_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return localDay(d)});
 return {profile:demoProfile,meals:[{id:'demo-meal',user_id:'demo',day:localDay(),name:'Almoço · frango, arroz e feijão',calories:840,protein:72,carbs:92,fat:20,created_at:''}],checkins:days.map((day,i)=>({id:`demo-${i}`,user_id:'demo',day,sleep:7.5,energy:9,soreness:3,water:i===0?1500:2000})),workouts:[],messages:[]};
}
export function FormaProvider({children}:{children:ReactNode}) {
 const [user,setUser]=useState<User|null>(null),[authReady,setAuthReady]=useState(false),[creatingUser,setCreatingUser]=useState(false),[authError,setAuthError]=useState(''),[retryCount,setRetryCount]=useState(0),[locked,setLocked]=useState(true),[modal,setModal]=useState<ModalKind>(null),[preview,setPreview]=useState<Records|null>(null);
 const cache=useQueryClient(),router=useRouter();
 useEffect(()=>{
  setPreview(makePreview());let active=true;
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   if(!active)return;setUser(session?.user??null);
   if(['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event)){void router.invalidate(); if(event!=='SIGNED_OUT')void cache.invalidateQueries({queryKey:['forma']});}
  });
  void supabase.auth.getSession().then(({data,error})=>{
   if(!active)return;
   if(error)setAuthError('Não foi possível verificar a sessão. Tente novamente.');
   setUser(data.session?.user??null);setAuthReady(true);
  }).catch(()=>{if(active){setAuthError('Não foi possível verificar a sessão. Tente novamente.');setAuthReady(true)}});
  return ()=>{active=false;subscription.unsubscribe()};
 },[cache,router]);
 useEffect(()=>{
  if(locked||!authReady||user||authError)return;
  let active=true;
  setCreatingUser(true);
  void supabase.auth.signInAnonymously().then(({data,error})=>{
   if(!active)return;
   if(error){
    setAuthError('O login não usa e-mail, mas o Supabase está recusando a sessão anônima. Ative "Anonymous sign-ins" no Supabase/Lovable e tente novamente.');
    setLocked(true);
   }else if(!data.user){
    setAuthError('O Supabase não retornou uma sessão anônima. Tente novamente.');
    setLocked(true);
   }else setUser(data.user);
  }).catch(()=>{
   if(active){setAuthError('Não foi possível conectar ao Supabase. Verifique a conexão e tente novamente.');setLocked(true)}
  }).finally(()=>{if(active)setCreatingUser(false)});
  return ()=>{active=false};
 },[locked,authReady,user,authError,retryCount]);
 const query=useQuery({queryKey:['forma',user?.id],enabled:!!user&&!locked,queryFn:async()=>{
  if(!user)throw new Error('Entre para carregar seus registros.');
  const [p,m,c,w,h]=await Promise.all([supabase.from('profiles').select('*').eq('id',user.id).single(),supabase.from('meals').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100),supabase.from('checkins').select('*').eq('user_id',user.id).order('day',{ascending:false}).limit(366),supabase.from('workouts').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100),supabase.from('coach_messages').select('*').eq('user_id',user.id).order('created_at').limit(100)]);
  const error=p.error??m.error??c.error??w.error??h.error;if(error)throw error;
  if(!p.data)throw new Error('Seu perfil não foi encontrado.');
  return {profile:p.data,meals:m.data??[],checkins:c.data??[],workouts:w.data??[],messages:h.data??[]};
 }});
 useEffect(()=>{if(query.data && !query.data.profile.onboarded)setModal('profile')},[query.data]);
 const empty:Records={profile:{...demoProfile,id:user?.id??'',name:'',onboarded:false},meals:[],checkins:[],workouts:[],messages:[]};
 const records=user?(query.data??empty):(locked?(preview??empty):empty);
 const refresh=async()=>{await cache.invalidateQueries({queryKey:['forma',user?.id]})};
 const unlock=()=>{setAuthError('');setLocked(false)};
 const lock=()=>{setModal(null);setLocked(true);void cache.removeQueries({queryKey:['forma']})};
 const retryAuth=()=>{setAuthError('');setRetryCount(count=>count+1);setLocked(false)};
 const loading=!locked&&(!authReady||creatingUser||(!user&&!authError)||(!!user&&query.isPending));
 return <Context.Provider value={{...records,user,loading,demo:!user,locked,authError,modal,setModal,unlock,lock,retryAuth,refresh,updateDemo:patch=>setPreview(current=>({...current??empty,...patch}))}}>{query.isError&&!locked&&<div className="p-4 text-center text-primary">Não foi possível carregar seus registros. Tente entrar novamente.</div>}{children}</Context.Provider>;
}
export function useForma(){const c=useContext(Context);if(!c)throw new Error('FORMA context missing');return c}
