import { PGlite } from "./.local-sql/node_modules/@electric-sql/pglite/dist/index.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const pg = new PGlite();
const a = "00000000-0000-4000-a000-000000000001",
  b = "00000000-0000-4000-a000-000000000002";
try {
  await pg.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.identities(user_id uuid,provider text);create table auth.users(id uuid primary key,email_confirmed_at timestamptz);create table auth.sessions(id uuid primary key,user_id uuid);
create function auth.uid() returns uuid language sql as $$select current_setting('test.member_id')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',auth.uid(),'aal','aal1')$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('${a}',now()),('${b}',now());insert into auth.sessions select id,id from auth.users;`);
  for (const file of ["schema", "budget", "studio-upgrade", "community", "manager-ai"])
    await pg.exec(fs.readFileSync(file + ".sql", "utf8"));
  await pg.exec(
    "set role authenticated;set test.member_id='00000000-0000-4000-a000-000000000001'",
  );
  await assert.rejects(
    pg.exec("select join_studio('v1')"),
    /registration closed/,
  );
  await pg.exec("reset role;update studio_private.flags set registration=true");
  await pg.exec("set role authenticated");
  await assert.rejects(pg.exec("select join_studio('v1')"), /google required/);
  await pg.exec(
    "reset role;insert into auth.identities select id,'google' from auth.users",
  );
  const query = async (q) => (await pg.query(q)).rows[0];
  await pg.exec(
    `set role authenticated;set test.member_id='${a}';select join_studio('v1');select study_save('[{"kind":"goal","rev":0,"payload":{"minutes":60}}]');`,
  );
  assert(
    (await query("select diagnostic_finish('[2,0,1,2]') r")).r.every(
      (x) => x.right,
    ),
  );
  await assert.rejects(pg.exec("select studio_admin()"));
  await assert.rejects(
    pg.exec(`select study_save('[{"kind":"goal","rev":0,"payload":{}}]')`),
  );
  await pg.exec(`set test.member_id='${b}';select join_studio('v1');`);
  assert.equal((await query("select count(*) n from study_records")).n, 0);
  await pg.exec(
    "reset role;update studio_private.flags set enabled=true,cap=100000;",
  );
  const reserve = async (id, n) =>
    (
      await query(
        `select member_reserve('${id}','${id}','writing','mock',${n},'same') r`,
      )
    ).r;
  assert((await reserve(a, 50000)).id);
  assert.equal((await reserve(a, 50000)).id, null);
  assert.equal((await reserve(b, 50001)).id, null);
  assert((await reserve(b, 50000)).id);
  await pg.exec(`update studio_private.members set manager=true where id='${a}';`)
  assert((await reserve(a,0)).unlimited)
  assert.equal((await reserve(a,100)).id,null)
  for(const task of ["writing","voice","review","check","diagnose","expressive","insight","readingTask"]){
    const {r}=await query(`select member_reserve('${a}','${a}','${task}','mock',9000000,'new-${task}') r`)
    assert.equal(!!r.id,task!=="review")
  }
  assert.equal((await reserve(b,1)).id,null)
  await pg.exec("update studio_private.flags set enabled=false")
  assert.equal((await reserve(a,0)).enabled,false)
  await pg.exec(fs.readFileSync("withdraw.sql", "utf8"));
  await pg.exec("set role authenticated");
  await assert.rejects(
    pg.exec(`select oti_withdraw('${a}','${a}')`),
    /permission denied/,
  );
  await pg.exec("reset role;set role service_role");
  await assert.rejects(
    pg.exec(`select oti_withdraw('${a}','${b}')`),
    /inactive/,
  );
  await pg.exec(`select oti_withdraw('${a}','${a}');reset role`);
  assert.equal((await query("select count(*) n from study_records")).n, 0);
  assert.equal((await query("select count(*) n from auth.users")).n, 2);
  assert.equal((await query("select id from studio_private.members")).id, b);
  console.log(
    "PASS isolated records, revision conflicts, admin denial, reservation and global cap",
  );
} catch (e) {
  console.error(e.message, e.position);
  process.exitCode = 1;
} finally {
  await pg.close();
}
