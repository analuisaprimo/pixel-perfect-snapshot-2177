import { describe,it,expect } from 'vitest';
import { nutritionTargets,readiness,streakDays,DEFAULT_MEALS,DEFAULT_WORKOUTS } from '@/lib/forma';
describe('FORMA safety and defaults',()=>{
 it('defaults to four workouts per week',()=>expect(DEFAULT_WORKOUTS).toBe(4));
 it('defaults to two meals per day',()=>expect(DEFAULT_MEALS).toBe(2));
 it('never sets male calories below 1500',()=>expect(nutritionTargets({sex:'male',weight:40,height:140,age:90}).calories).toBe(1500));
 it('never sets female calories below 1200',()=>expect(nutritionTargets({sex:'female',weight:40,height:140,age:90}).calories).toBe(1200));
 it('prioritizes protein in the requested 1.6–2.2g/kg range',()=>{const target=nutritionTargets({sex:'female',weight:70,height:165,age:28});expect(target.protein).toBe(126);expect(target.protein/70).toBeGreaterThanOrEqual(1.6);expect(target.protein/70).toBeLessThanOrEqual(2.2)});
 it('uses a moderate 15 percent deficit above safe floor',()=>expect(nutritionTargets({sex:'male',weight:80,height:180,age:30}).calories).toBe(2270));
 it('readiness stays within 0 to 100',()=>{expect(readiness(8,10,0)).toBe(100);expect(readiness(0,0,10)).toBe(0)});
 it('streak counts distinct consecutive check-in dates',()=>expect(streakDays(['2026-11-29','2026-11-28','2026-11-28','2026-11-27'],'2026-11-29')).toBe(3));
 it('a rest day today preserves yesterday streak',()=>expect(streakDays(['2026-11-28','2026-11-27'],'2026-11-29')).toBe(2));
 it('a gap breaks the streak',()=>expect(streakDays(['2026-11-27'],'2026-11-29')).toBe(0));
});
