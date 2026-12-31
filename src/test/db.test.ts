import { it, expect } from 'vitest'
import { starterPlans } from '../features/starterRoutine'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
it('applies migrations, isolates owners, rejects forged writes and duplicate recoveries', async () => {
  const db = new PGlite()
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');`)
    for (const file of readdirSync('supabase/migrations').sort())
      await db.exec(readFileSync('supabase/migrations/' + file, 'utf8'))
    await db.exec(`set role authenticated; set test.uid='00000000-0000-4000-8000-000000000001';
insert into water(day,ml) values('2026-01-01',250);
update water set version=2,ml=500;
insert into recoveries(day) values('2026-01-04')`)
    await expect(db.exec("insert into recoveries(day) values('2026-01-04')")).rejects.toThrow()
    await db.exec(`insert into profiles(day,name,height,baseline,objective,target,water,calories,focus,step,theme,sound,vibrate,reduce,zone,alerts) values ('2026-01-01','Test',165,60,'Fitness',0,2000,2200,array['','','','','',''],11,'mint',false,false,false,'UTC','{}');
insert into supplements(id,day,name,dose,history,archived,remind) values ('00000000-0000-4000-8000-000000000003','2026-01-01','Example','','[{"from":"2026-01-01","days":[3],"times":["08:00"]}]',false,true);
insert into intakes(day,supplement_id,slot) values ('2026-01-01','00000000-0000-4000-8000-000000000003','08:00');`)
    await db.exec(
      `insert into sessions(day,name,items) values('2026-01-01','Sample','[{"name":"Curl","sets":1,"reps":2,"seconds":0,"kg":0}]')`,
    )
    await expect(db.exec('update sessions set version=2,finished=now()')).rejects.toThrow()
    await db.exec(
      `update sessions set version=2,finished=now(),items=jsonb_set(items,'{0,result}','"done"')`,
    )
    await expect(db.exec('update profiles set version=2,baseline=65')).rejects.toThrow(
      'Baseline locked',
    )
    const template = starterPlans()
    const initialize = (finish: boolean, payload = template) =>
      db.query('select public.apply_starter_routine($1::jsonb,array[0,1,2,3,4,5]::smallint[],$2)', [
        JSON.stringify(payload),
        finish,
      ])
    const counts = () =>
      db.query<{ weekday: number; count: number }>(
        'select weekday,jsonb_array_length(items) as count from plans order by weekday',
      )
    await db.exec(
      "insert into plans(day,weekday,name,items) values('2026-01-01',2,'Cleared','[]'),('2026-01-01',0,'Personal','[]')",
    )
    await db.query('update plans set version=2,items=$1::jsonb where weekday=0', [
      JSON.stringify(template[0].items.slice(0, 1)),
    ])
    const originalSessions = await db.query('select * from sessions')
    await initialize(false)
    await initialize(false)
    expect((await counts()).rows.map((row) => row.count)).toEqual([1, 6, 0, 6, 6, 5])
    expect((await db.query('select * from sessions')).rows).toEqual(originalSessions.rows)
    await db.exec('delete from plans where weekday=1')
    await initialize(false)
    expect((await counts()).rows).toHaveLength(5)
    await expect(db.exec('update water set ml=600')).rejects.toThrow('Conflict')
    await expect(
      db.exec(
        "insert into intakes(day,supplement_id,slot) values ('2026-01-01','00000000-0000-4000-8000-000000000003','08:00')",
      ),
    ).rejects.toThrow()
    await db.exec("set test.uid='00000000-0000-4000-8000-000000000002'")
    expect((await counts()).rows).toHaveLength(0)
    await db.exec(
      "insert into profiles(day,name,height,baseline,objective,target,water,calories,focus,step,theme,sound,vibrate,reduce,zone,alerts) values ('2026-01-01','Fresh',165,60,'Fitness',0,2000,2200,array['','','','','',''],10,'mint',false,false,false,'UTC','{}')",
    )
    const broken = structuredClone(template)
    broken[5].items = []
    await expect(initialize(true, broken)).rejects.toThrow('Incorrect starter day')
    expect((await counts()).rows).toHaveLength(0)
    expect((await db.query('select step from profiles')).rows).toEqual([{ step: 10 }])
    await Promise.all([initialize(true), initialize(true)])
    await initialize(true)
    expect((await counts()).rows.map((row) => row.count)).toEqual([6, 6, 5, 6, 6, 5])
    expect((await db.query('select weekday,name,items from plans order by weekday')).rows).toEqual(
      template,
    )
    expect((await db.query('select step from profiles')).rows).toEqual([{ step: 11 }])
    expect((await db.query("select snapshot()->'water' as logs")).rows).toEqual([{ logs: [] }])
    await db.exec(
      "insert into goal_history(day,created_at,water,calories) values('2026-01-01','2026-01-01T08:00:00Z',2000,2200),('2026-01-02','2026-01-02T08:00:00Z',2500,2200),('2026-01-02','2026-01-02T18:00:00Z',3000,2400)",
    )
    const goals = await db.query<{ logs: Array<{ day: string; water: number }> }>(
      "select snapshot()->'goal_history' as logs",
    )
    expect(goals.rows[0].logs[0].day).toBe('2026-01-02')
    expect(goals.rows[0].logs[0].water).toBe(3000)
    await db.exec("set test.uid='00000000-0000-4000-8000-000000000001'")
    const prof = (await db.query<{ id: string; version: number }>('select id, version from profiles')).rows[0]
    const atomic = await db.query<{ res: { profile: { water: number; version: number }; goal_history: { water: number; day: string } | null } }>(
      'select public.save_profile_with_goal_history($1::uuid, $2, $3::date, $4::jsonb) as res',
      [prof.id, prof.version, '2026-01-05', JSON.stringify({ water: 2800, calories: 2300 })],
    )
    expect(atomic.rows[0].res.profile.water).toBe(2800)
    expect(atomic.rows[0].res.profile.version).toBe(prof.version + 1)
    expect(atomic.rows[0].res.goal_history?.water).toBe(2800)
    expect(atomic.rows[0].res.goal_history?.day).toBe('2026-01-05')
    await expect(
      db.query(
        'select public.save_profile_with_goal_history($1::uuid, $2, $3::date, $4::jsonb)',
        [prof.id, prof.version, '2026-01-05', JSON.stringify({ water: 3000 })],
      ),
    ).rejects.toThrow('Conflict')
    await db.exec("set test.uid='00000000-0000-4000-8000-000000000002'")
    await expect(
      db.exec(
        "insert into water(user_id,day,ml) values('00000000-0000-4000-8000-000000000001','2026-01-01',10)",
      ),
    ).rejects.toThrow()
  } finally {
    await db.close()
  }
})
