import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { safetyPrompt } from './forma';
export const askCoach = createServerFn({method:'POST'})
.middleware([requireSupabaseAuth])
.inputValidator((input:unknown)=>z.object({message:z.string().min(1).max(3000)}).parse(input))
.handler(async ({data,context})=>{
 const {supabase,userId}=context;
 const [profile,meals,checkins,workouts,history,exerciseLibrary]=await Promise.all([
  supabase.from('profiles').select('*').eq('id',userId).single(),
  supabase.from('meals').select('day,name,calories,protein').eq('user_id',userId).order('created_at',{ascending:false}).limit(14),
  supabase.from('checkins').select('day,sleep,energy,soreness').eq('user_id',userId).order('day',{ascending:false}).limit(14),
  supabase.from('workouts').select('id,day,name,completed,created_at').eq('user_id',userId).order('created_at',{ascending:false}).limit(14),
  supabase.from('coach_messages').select('role,content').eq('user_id',userId).order('created_at',{ascending:false}).limit(10),
  supabase.from('exercises').select('name,muscle,sets,reps,suggested_weight,tip,split')
 ]);
 const readError=profile.error??meals.error??checkins.error??workouts.error??history.error??exerciseLibrary.error;
 if(readError) throw new Error('Não foi possível carregar o contexto completo para o coach.');
 const workoutIds=(workouts.data??[]).map(workout=>workout.id);
 const recentSets=workoutIds.length
  ?await supabase.from('workout_sets').select('workout_id,exercise,set_number,reps,weight,rpe').eq('user_id',userId).in('workout_id',workoutIds).order('set_number',{ascending:false}).limit(60)
  :{data:[],error:null};
 if(recentSets.error) throw new Error('Não foi possível carregar suas séries recentes para o coach.');
 const {generateMessage}=await import('@lovable.dev/ai-gateway');
 const messages = (history.data??[]).reverse().map(m=>({role:m.role === 'assistant' ? 'assistant' as const : 'user' as const,content:m.content}));
 const response=await generateMessage({model:'anthropic/claude-sonnet-5-5',max_tokens:1800,system:safetyPrompt+'\nContexto privado do usuário: '+JSON.stringify({profile:profile.data,meals:meals.data,checkins:checkins.data,workouts:workouts.data,recentSets:recentSets.data,exerciseLibrary:exerciseLibrary.data}),messages:[...messages,{role:'user',content:data.message}]});
 const text=response.content.flatMap(block=>block.type==='text'?[block.text]:[]).join('\n');
 if(!text) throw new Error('O coach não retornou uma resposta. Tente novamente mais tarde.');
 const saved=await supabase.from('coach_messages').insert([{user_id:userId,role:'user',content:data.message},{user_id:userId,role:'assistant',content:text}]);
 if(saved.error) throw new Error('Resposta recebida, mas não foi possível guardar a conversa.');
 return {text};
});
