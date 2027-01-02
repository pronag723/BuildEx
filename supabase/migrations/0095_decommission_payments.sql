


do $$ begin revoke execute on function public.place_order(uuid, text, text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.place_studio_order(uuid, text, text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.mark_order_paid(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.builder_start_work(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.builder_deliver(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.buyer_confirm_complete(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.cancel_order(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.builder_attach_delivery(uuid, text, text, bigint, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.builder_attach_delivery(uuid, text, text, bigint, text, text, jsonb) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.get_delivery_info(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.assign_studio_order(uuid, uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;



do $$ begin revoke execute on function public.mark_order_paid_internal(uuid, text, int, text, jsonb) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.record_pending_payment(uuid, text, int) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.record_pending_payment(uuid, text, int, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.record_payment_event(uuid, text, jsonb) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.record_ready_build_payment(uuid, text, int, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.mark_ready_build_purchase_paid_internal(uuid, text, int, jsonb) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.claim_payout_batch(uuid[], text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.finalize_payout_claim(text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.release_payout_claim(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.mark_payouts_processing(uuid[], text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.mark_payouts_sent(text, jsonb) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.mark_payouts_failed(text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;



do $$ begin revoke execute on function public.get_my_payout_summary() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.request_withdrawal(int) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.cancel_withdrawal(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_approve_withdrawal(uuid, int) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_reject_withdrawal(uuid, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_mark_withdrawal_sent(uuid, text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_mark_withdrawal_failed(uuid, text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_requeue_payout(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_mark_fiat_payout_sent(uuid, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.get_my_studio_payout_summary() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.request_studio_withdrawal(int) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.cancel_studio_withdrawal(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;



do $$ begin revoke execute on function public.open_dispute(uuid, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.resolve_dispute(uuid, text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.resolve_dispute(uuid, text, text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.list_open_disputes() from public, anon, authenticated; exception when undefined_function then null; end $$;



do $$ begin revoke execute on function public.create_ready_build(text, text, text, int) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.create_ready_build(text, text, text, int, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.update_ready_build(uuid, text, text, text, int, boolean) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.attach_ready_build_version(uuid, text, text, bigint, text, jsonb) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.attach_ready_build_media(uuid, text, text, text, int) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.reorder_ready_build_media(uuid, uuid[]) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.prepare_ready_build_delete(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.delete_ready_build(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.create_ready_build_purchase(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.get_ready_build_download(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.set_ready_build_disclosures(uuid, text, text, text, text, text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;



do $$ begin revoke execute on function public.admin_list_orders(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_list_orders(text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_get_user_orders(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;


notify pgrst, 'reload schema';
