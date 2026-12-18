-- =============================================================================
-- 0087: 유학생 정산 — 학생마다 예약금 · 잔금 · 대행비 · 매출의 금액과 날짜 (KAN-137)
--
-- 돈 구조(상품 규칙): 학생 한 명 총액 30만원 = 예약금 15만 + 잔금 15만.
--   그 가운데 15만 = 베트남 유학센터 서류 발급 대행비, 나머지 15만 = 매출 신고 대상.
-- 네 항목을 따로 둔다. 금액 기본값은 15만, 날짜는 비어 있으면 '아직'.
--   예약금 날짜 = 받은 날, 잔금 날짜 = 받은 날, 대행비 날짜 = 센터에 보낸 날, 매출 날짜 = 매출 신고한 날.
-- 직원이 금액 · 날짜를 직접 고친다. 자동 연동 · 세금계산서 발급은 없다.
--
-- 학생당 1줄(student_id 가 기본 키). 줄이 없으면 화면이 기본 금액을 보여 주고, 처음 저장할 때 만든다.
-- 학생 테이블(study_managed_students)에 칸을 붙이지 않은 까닭: 학생 본인 · 유학센터 계정이 그 테이블을 읽는다.
-- 이 테이블은 직원만 읽고 쓴다(is_glocare_staff, 0078). 어드민 화면은 service role 로 읽고 쓴다.
--
-- 안전: 새 테이블만 만든다. 기존 데이터 변경 없음. 여러 번 돌려도 같다.
-- ⚠ 이 SQL 을 먼저 실행한 뒤 배포한다 — 새 화면이 이 테이블을 쓴다.
-- 되돌림: drop table public.study_student_settlements;
-- =============================================================================
begin;

do $guard$
begin
  if to_regprocedure('public.is_glocare_staff()') is null then
    raise exception 'public.is_glocare_staff() 가 없다 — 0078 을 먼저 적용할 것';
  end if;
  if to_regprocedure('public.set_updated_at()') is null then
    raise exception 'public.set_updated_at() 가 없다';
  end if;
end $guard$;

create table if not exists public.study_student_settlements (
  student_id         uuid primary key references public.study_managed_students(id) on delete cascade,
  -- 예약금 (받은 돈)
  deposit_amount     integer not null default 150000 check (deposit_amount >= 0),
  deposit_date       date,
  -- 잔금 (받은 돈)
  balance_amount     integer not null default 150000 check (balance_amount >= 0),
  balance_date       date,
  -- 대행비 (베트남 유학센터 서류 발급 대행비 — 센터에 보낸 돈)
  agency_fee_amount  integer not null default 150000 check (agency_fee_amount >= 0),
  agency_fee_date    date,
  -- 매출 (매출 신고 대상)
  revenue_amount     integer not null default 150000 check (revenue_amount >= 0),
  revenue_date       date,
  memo               text,
  updated_by         uuid references auth.users(id) on delete set null,
  created_at         timestamptz not null default timezone('utc', now()),
  updated_at         timestamptz not null default timezone('utc', now())
);

comment on table public.study_student_settlements is
  '유학생 정산(KAN-137). 학생당 1줄. 예약금 · 잔금(받은 날) · 대행비(센터에 보낸 날) · 매출(신고한 날)의 금액과 날짜. 날짜가 비면 아직. 직원 전용';

drop trigger if exists trg_study_student_settlements_updated_at on public.study_student_settlements;
create trigger trg_study_student_settlements_updated_at
  before update on public.study_student_settlements
  for each row execute function public.set_updated_at();

alter table public.study_student_settlements enable row level security;
revoke all on public.study_student_settlements from anon;

drop policy if exists study_student_settlements_staff_all on public.study_student_settlements;
create policy study_student_settlements_staff_all on public.study_student_settlements
  for all to authenticated
  using (public.is_glocare_staff())
  with check (public.is_glocare_staff());

commit;

-- 확인 — has_table true, rls_on true, policies 1, rows 0
select
  to_regclass('public.study_student_settlements') is not null as has_table,
  (select relrowsecurity from pg_class where oid = 'public.study_student_settlements'::regclass) as rls_on,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'study_student_settlements') as policies,
  (select count(*) from public.study_student_settlements) as rows;
