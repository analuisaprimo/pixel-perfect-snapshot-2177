import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import { demoProfile, localDay, type Profile, type Meal, type Checkin, type Workout, type CoachMessage } from '@/lib/forma';
export type ModalKind='auth'|'profile'|'checkin'|'meal'|null;
type Records={profile:Profile;meals:Meal[];checkins:Checkin[];workouts:Workout[];messages:CoachMessage[]};
type FormaContext=Records & {user:User|null;loading:boolean;demo:boolean;modal:ModalKind;setModal:(m:ModalKind)=>void;refresh:()=>Promise<void>;updateDemo:(patch:Partial<Records>)=>void};
const Context=createContext<FormaContext|null>(null);
function makePreview():Records {
 const days=Array.from({length:4},(_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return localDay(d)});
 return {profile:demoProfile,meals:[{id:'demo-meal',user_id:'demo',day:localDay(),name:'Almoço · frango, arroz e feijão',calories:840,protein:72,carbs:92,fat:20,created_at:''}],checkins:days.map((day,i)=>({id:`demo-${i}`,user_id:'demo',day,sleep:7.5,energy:9,soreness:3,water:i===0?1500:2000})),workouts:[],messages:[]};
}
export function FormaProvider({children}:{children:ReactNode}) {
 const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true),[modal,setModal]=useState<ModalKind>(null),[preview,setPreview]=useState<Records|null>(null);
 const cache=useQueryClient(),router=useRouter();
 useEffect(()=>{
  setPreview(makePreview());let active=true;
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   if(!active)return;setUser(session?.user??null);setLoading(false);
   if(['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event)){void router.invalidate(); if(event!=='SIGNED_OUT')void cache.invalidateQueries({queryKey:['forma']});}
  });
  void supabase.auth.getUser().then(({data})=>{if(active){setUser(data.user);setLoading(false)}});
  return ()=>{active=false;subscription.unsubscribe()};
 },[cache,router]);
 const query=useQuery({queryKey:['forma',user?.id],enabled:!!user,queryFn:async()=>{
  if(!user)throw new Error('Entre para carregar seus registros.');
  const [p,m,c,w,h]=await Promise.all([supabase.from('profiles').select('*').eq('id',user.id).single(),supabase.from('meals').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100),supabase.from('checkins').select('*').eq('user_id',user.id).order('day',{ascending:false}).limit(366),supabase.from('workouts').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100),supabase.from('coach_messages').select('*').eq('user_id',user.id).order('created_at').limit(100)]);
  const error=p.error??m.error??c.error??w.error??h.error;if(error)throw error;
  if(!p.data)throw new Error('Seu perfil não foi encontrado.');
  return {profile:p.data,meals:m.data??[],checkins:c.data??[],workouts:w.data??[],messages:h.data??[]};
 }});
 useEffect(()=>{if(query.data && !query.data.profile.onboarded)setModal('profile')},[query.data]);
 const empty:Records={profile:{...demoProfile,id:user?.id??'',name:'',onboarded:false},meals:[],checkins:[],workouts:[],messages:[]};
 const records=user?(query.data??empty):(preview??empty);
 const refresh=async()=>{await cache.invalidateQueries({queryKey:['forma',user?.id]})};
 return <Context.Provider value={{...records,user,loading:loading||(!!user&&query.isPending),demo:!user,modal,setModal,refresh,updateDemo:patch=>setPreview(current=>({...current??empty,...patch}))}}>{query.isError&&<div className="p-4 text-center text-primary">Não foi possível carregar seus registros. Tente entrar novamente.</div>}{children}</Context.Provider>;
}
export function useForma(){const c=useContext(Context);if(!c)throw new Error('FORMA context missing');return c}
