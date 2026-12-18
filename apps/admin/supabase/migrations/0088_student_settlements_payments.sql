-- =============================================================================
-- 0088: 유학생 정산 다시 짬 — 서비스 금액 + 입금 내역(여러 번) + 대행비 + 매출 신고액 (KAN-140)
--
-- 0087 의 예약금 · 잔금 구분은 의미가 없어 없앤다(김병준 결정 2026-12-18).
--   서비스 금액   service_amount  — 학생이 내야 할 총액, 기본 300,000원, 직원이 고친다.
--   입금 내역     payments        — [{"date":"YYYY-MM-DD","amount":정수}, ...] 몇 번이든 나눠 낸 그대로.
--   대행비        agency_fee_amount (0087 칸 그대로) — 유학센터 서류 발급 대행비, 금액만.
--   매출 신고액   revenue_amount · revenue_date (0087 칸 그대로) + revenue_memo(새 칸).
--
-- 이 파일은 칸을 더하기만 한다 → 먼저 실행해도 지금 운영 화면이 깨지지 않는다.
--   예전 칸(deposit_* · balance_* · agency_fee_date · memo)은 0089 에서 지운다(새 화면 배포 뒤).
-- 이미 저장된 줄이 있으면 옮긴다: 날짜가 든 예약금 · 잔금 → 입금 내역 한 줄씩, memo → revenue_memo.
--   (2026-12-18 확인 때 저장된 줄 0개)
--
-- 순서: ① 이 SQL 실행 → ② 새 화면 배포 → ③ 0089 실행
-- 되돌림: alter table public.study_student_settlements
--           drop column service_amount, drop column payments, drop column revenue_memo;
-- =============================================================================
begin;

alter table public.study_student_settlements
  add column if not exists service_amount integer not null default 300000,
  add column if not exists payments       jsonb   not null default '[]'::jsonb,
  add column if not exists revenue_memo   text;

do $c$
begin
  if not exists (select 1 from pg_constraint where conname = 'study_student_settlements_service_amount_check') then
    alter table public.study_student_settlements
      add constraint study_student_settlements_service_amount_check check (service_amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'study_student_settlements_payments_array') then
    alter table public.study_student_settlements
      add constraint study_student_settlements_payments_array check (jsonb_typeof(payments) = 'array');
  end if;
end $c$;

-- 이미 있는 줄 옮기기 (입금 내역이 아직 빈 줄만 — 여러 번 돌려도 같다)
update public.study_student_settlements s
set payments = coalesce((
      select jsonb_agg(p.obj order by p.d)
      from (
        select s.deposit_date as d, jsonb_build_object('date', to_char(s.deposit_date, 'YYYY-MM-DD'), 'amount', s.deposit_amount) as obj
        where s.deposit_date is not null
        union all
        select s.balance_date, jsonb_build_object('date', to_char(s.balance_date, 'YYYY-MM-DD'), 'amount', s.balance_amount)
        where s.balance_date is not null
      ) p
    ), '[]'::jsonb),
    revenue_memo = coalesce(s.revenue_memo, s.memo)
where s.payments = '[]'::jsonb;

comment on table public.study_student_settlements is
  '유학생 정산(KAN-137 · KAN-140). 학생당 1줄. 서비스 금액, 입금 내역(payments jsonb), 대행비 금액, 매출 신고액 · 신고일 · 메모. 직원 전용';
comment on column public.study_student_settlements.payments is
  '입금 내역 [{"date":"YYYY-MM-DD","amount":원}] — 실제 입금 한 건 = 한 줄';

commit;

-- 확인 — 새 칸 3개 true, 줄 수
select
  exists (select 1 from information_schema.columns where table_schema='public' and table_name='study_student_settlements' and column_name='service_amount') as has_service_amount,
  exists (select 1 from information_schema.columns where table_schema='public' and table_name='study_student_settlements' and column_name='payments') as has_payments,
  exists (select 1 from information_schema.columns where table_schema='public' and table_name='study_student_settlements' and column_name='revenue_memo') as has_revenue_memo,
  (select count(*) from public.study_student_settlements) as rows;
