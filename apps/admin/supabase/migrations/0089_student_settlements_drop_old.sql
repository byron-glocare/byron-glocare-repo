-- =============================================================================
-- 0089: 유학생 정산 — 0087 의 예전 칸 지우기 (KAN-140)
--
-- ⚠ 0088 실행 + 새 정산 화면 배포가 끝난 뒤에 실행한다.
--   새 화면은 아래 칸을 읽지도 쓰지도 않는다(코드 전수 확인). 옛 화면이 살아 있을 때 돌리면 옛 화면이 깨진다.
-- 지우는 칸: deposit_amount · deposit_date · balance_amount · balance_date (예약금 · 잔금 — 입금 내역으로 대체)
--            agency_fee_date (대행비는 금액만) · memo (revenue_memo 로 옮김, 0088)
-- 되돌림: 칸을 다시 더할 수는 있지만 값은 돌아오지 않는다 — 0088 이 이미 입금 내역 · revenue_memo 로 옮겨 두었다.
-- =============================================================================
begin;

do $guard$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='study_student_settlements' and column_name='payments') then
    raise exception '0088 을 먼저 실행할 것 (payments 칸 없음)';
  end if;
  -- 옮기지 않은 값이 남아 있으면 멈춘다
  if exists (select 1 from public.study_student_settlements
             where (deposit_date is not null or balance_date is not null) and payments = '[]'::jsonb) then
    raise exception '예약금 · 잔금 날짜가 있는데 입금 내역이 빈 줄이 있다 — 0088 의 옮기기를 다시 돌릴 것';
  end if;
  if exists (select 1 from public.study_student_settlements where memo is not null and revenue_memo is null) then
    raise exception 'memo 가 revenue_memo 로 옮겨지지 않은 줄이 있다';
  end if;
end $guard$;

alter table public.study_student_settlements
  drop column if exists deposit_amount,
  drop column if exists deposit_date,
  drop column if exists balance_amount,
  drop column if exists balance_date,
  drop column if exists agency_fee_date,
  drop column if exists memo;

commit;

-- 확인 — 남은 칸 목록
select string_agg(column_name, ', ' order by ordinal_position) as columns
from information_schema.columns
where table_schema = 'public' and table_name = 'study_student_settlements';
