
do $$
declare
  fn record;
  targets text[] := array[
    'record_checkout_acceptance',
    'open_dispute_pre_legal',
    'resolve_dispute_pre_legal',
    '_post_order_event',
    '_ensure_order_conversation',
    '_ensure_studio_conversation',
    '_require_studio_moderator',
    'is_active_studio_employee',
    'recompute_all_ranks',
    'recompute_builder_rank',
    'recompute_builder_review_stats'
  ];
begin
  for fn in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = any (targets)
  loop
    execute format('revoke all on function %s from public, anon, authenticated', fn.sig);
    raise notice 'revoked: %', fn.sig;
  end loop;
end
$$;

select p.oid::regprocedure as still_callable_by_anon
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'record_checkout_acceptance', 'open_dispute_pre_legal', 'resolve_dispute_pre_legal',
    '_post_order_event', '_ensure_order_conversation', '_ensure_studio_conversation',
    '_require_studio_moderator', 'is_active_studio_employee',
    'recompute_all_ranks', 'recompute_builder_rank', 'recompute_builder_review_stats'
  )
  and (has_function_privilege('anon', p.oid, 'execute')
       or has_function_privilege('authenticated', p.oid, 'execute'));
