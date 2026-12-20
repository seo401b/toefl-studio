create or replace view studio_private.oti_review_queue as
with parsed as (
 select owner, created_at, case when pg_input_is_valid(body,'jsonb') then body::jsonb end as report
 from studio_private.reports where not closed
)
select report->>'item' as item, count(*) as reports, count(distinct owner) as reporters,
max(created_at) as latest, array_agg(distinct report->>'reason') as reasons
from parsed where report->>'version'='2' and report->>'item' is not null
group by report->>'item' having count(*)>=2;
revoke all on studio_private.oti_review_queue from public,anon,authenticated;
grant select on studio_private.oti_review_queue to service_role;
