-- 0086: 직원 Claude 조회용 뷰와 조회 전용 계정
-- 목적: 직원 각자의 Claude 가 유학 DB 를 조회만 할 수 있게, 조회 전용 계정(staff_reader)과 조회용 뷰(staff_read 스키마)를 만든다.
--   여는 것: 학생 이름 · 토픽 · 비자 · 소속 센터, 지원(대학 · 학과 · 학기 · 지망 · 상태 · 기한), 서류 목록과 제출 상태,
--            대학 · 학과 · 모집 · 모집요강 · 학기 일정 · 내야 할 서류, 대학 양식 파일 다운로드 주소(공개 보관함)
--   열지 않는 것: 생년월일 · 여권번호 · 전화번호 · 이메일 · 메모, 학생이 올린 파일과 파일 이름, 이 DB 에 남아 있는 옛 요양 표 전부
--   staff_reader 는 staff_read 의 뷰 12개만 읽는다. public 의 표는 읽지 못한다.
--   계정에는 조회 시간 제한 8초, 읽기 전용 기본값, 동시 접속 10개 제한을 건다. 여기서는 로그인할 수 없는 상태로 만든다.
-- 알아 둘 것: 이 DB 의 public 함수 일부와 net 스키마는 모든 계정이 부를 수 있게 열려 있다(anon 키로도 부를 수 있는 기존 상태).
--            조회 연결 프로그램은 읽기 전용 트랜잭션으로만 질의한다. 이 파일은 그 기존 권한을 바꾸지 않는다.
-- 되돌림: DROP SCHEMA staff_read CASCADE; DROP ROLE staff_reader;
BEGIN;
SET LOCAL lock_timeout = '10s';

DO $guard$
BEGIN
 IF current_user <> 'postgres' THEN RAISE EXCEPTION 'Run as postgres so the views are owned by postgres'; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'staff_reader') THEN RAISE EXCEPTION 'role staff_reader already exists'; END IF;
 IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'staff_read') THEN RAISE EXCEPTION 'schema staff_read already exists'; END IF;
END $guard$;

-- 조회 전용 계정. 여기서는 로그인할 수 없는 상태로 만든다(비밀번호는 저장소 밖에서 따로 정한다).
CREATE ROLE staff_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 10;
ALTER ROLE staff_reader SET statement_timeout = '8s';
ALTER ROLE staff_reader SET idle_in_transaction_session_timeout = '15s';
ALTER ROLE staff_reader SET default_transaction_read_only = on;
ALTER ROLE staff_reader SET search_path = staff_read;

CREATE SCHEMA staff_read AUTHORIZATION postgres;
COMMENT ON SCHEMA staff_read IS '직원 Claude 조회용 뷰. 여기 있는 뷰만 staff_reader 가 읽는다. 원래 표는 읽지 못한다';
REVOKE ALL ON SCHEMA staff_read FROM PUBLIC;
GRANT USAGE ON SCHEMA staff_read TO staff_reader;

CREATE VIEW staff_read.students AS
SELECT s.id AS student_id, s.name, s.topik_level, s.current_visa, s.location, s.source, s.locale,
  o.name_ko AS center_org, o.name_vi AS center_org_vi,
  (s.auth_user_id IS NOT NULL) AS signed_up, s.created_at, s.closed_at
FROM public.study_managed_students s
LEFT JOIN public.study_center_orgs o ON o.id = s.org_id;
COMMENT ON VIEW staff_read.students IS '유학 학생. center_org 는 학생을 등록한 현지 유학센터. closed_at 이 있으면 종료된 학생. 생년월일 · 여권번호 · 전화번호 · 이메일 · 메모는 없다(어드민 학생 상세에서 본다)';

CREATE VIEW staff_read.applications AS
SELECT a.id AS application_id, a.student_id, s.name AS student_name,
  u.id AS university_id, u.name_ko AS university, COALESCE(d.name_ko, a.target_department_label) AS department,
  a.term, a.priority, a.status, a.next_action, a.next_deadline,
  a.selected_language, a.selected_location,
  a.last_review_at, a.submitted_to_university_at, a.accepted_at, a.enrolled_at, a.cancelled_at, a.created_at
FROM public.study_applications a
JOIN public.study_managed_students s ON s.id = a.student_id
LEFT JOIN public.study_offerings f ON f.id = a.offering_id
LEFT JOIN public.study_admission_specs sp ON sp.id = a.admission_spec_id
LEFT JOIN public.universities u ON u.id = COALESCE(f.university_id, sp.university_id)
LEFT JOIN public.departments d ON d.id = COALESCE(a.target_department_id, f.department_id);
COMMENT ON VIEW staff_read.applications IS '학생의 대학 지원. priority 지망 순위(1~3). status 예: payment_pending 결제 대기, docs_complete 서류 완료. next_action 다음 할 일, next_deadline 그 기한';

CREATE VIEW staff_read.student_final_docs AS
SELECT fd.id AS final_doc_id, fd.student_id, s.name AS student_name, fd.application_id,
  u.name_ko AS university, fd.doc_name, fd.finalized_at, fd.submitted_at
FROM public.study_student_final_docs fd
JOIN public.study_managed_students s ON s.id = fd.student_id
LEFT JOIN public.study_applications a ON a.id = fd.application_id
LEFT JOIN public.study_offerings f ON f.id = a.offering_id
LEFT JOIN public.study_admission_specs sp ON sp.id = a.admission_spec_id
LEFT JOIN public.universities u ON u.id = COALESCE(f.university_id, sp.university_id);
COMMENT ON VIEW staff_read.student_final_docs IS '학생이 대학에 낼 최종 서류의 목록과 상태. finalized_at 확정한 때, submitted_at 최종 제출한 때(없으면 아직 안 냄). 파일 자체는 없다(어드민에서 본다)';

CREATE VIEW staff_read.student_uploaded_docs AS
SELECT sf.id AS upload_id, sf.student_id, s.name AS student_name,
  split_part(sf.doc_key, '::', 1) AS doc_key, NULLIF(split_part(sf.doc_key, '::', 2), '') AS doc_name,
  sf.mime_type, sf.created_at AS uploaded_at
FROM public.study_student_submission_files sf
JOIN public.study_managed_students s ON s.id = sf.student_id;
COMMENT ON VIEW staff_read.student_uploaded_docs IS '학생이 올린 서류의 종류와 올린 때. doc_name 은 서류 이름. 파일 자체와 파일 이름은 없다(어드민에서 본다)';

CREATE VIEW staff_read.universities AS
SELECT u.id AS university_id, u.name_ko, u.name_vi, u.region_ko, u.region_vi, u.tier, u.active, u.dormitory, u.website_url
FROM public.universities u;
COMMENT ON VIEW staff_read.universities IS '대학';

CREATE VIEW staff_read.departments AS
SELECT d.id AS department_id, d.university_id, u.name_ko AS university, d.name_ko, d.name_vi,
  d.category, d.course, d.degree_years, d.study_period, d.tuition_ko, d.scholarship_ko, d.dept_url, d.active
FROM public.departments d
JOIN public.universities u ON u.id = d.university_id;
COMMENT ON VIEW staff_read.departments IS '대학의 학과(홈페이지에 보이는 소개 정보)';

CREATE VIEW staff_read.offerings AS
SELECT f.id AS offering_id, f.university_id, u.name_ko AS university, f.department_id, d.name_ko AS department,
  f.term, f.intake_quota, f.total_quota, f.status, f.available_languages, f.location_options
FROM public.study_offerings f
JOIN public.universities u ON u.id = f.university_id
LEFT JOIN public.departments d ON d.id = f.department_id;
COMMENT ON VIEW staff_read.offerings IS '모집(학과 × 학기). status: draft 준비 중, published 공개. intake_quota 글로케어 인원, total_quota 전체 인원';

CREATE VIEW staff_read.admission_specs AS
SELECT sp.id AS spec_id, sp.university_id, u.name_ko AS university, sp.term, sp.admission_category, sp.program_type,
  sp.status, sp.approved_at, sp.is_online_submission, sp.online_guide_url, sp.online_form_url,
  sp.eligibility, sp.schedule, sp.tuition, sp.scholarships, sp.required_documents,
  CASE WHEN sp.source_file_url LIKE '%/storage/v1/object/public/%' THEN sp.source_file_url END AS source_file_url
FROM public.study_admission_specs sp
JOIN public.universities u ON u.id = sp.university_id;
COMMENT ON VIEW staff_read.admission_specs IS '대학 모집요강. status: draft 작성 중, approved 승인, archived 보관. source_file_url 은 모집요강 원본 파일 다운로드 주소(공개 보관함에 있는 것만 보이고, 없으면 어드민에서 받는다)';

CREATE VIEW staff_read.spec_terms AS
SELECT t.id AS spec_term_id, t.spec_id, u.name_ko AS university, t.term, t.schedule, t.schedule_language, t.notes, t.closed_at
FROM public.study_spec_terms t
JOIN public.study_admission_specs sp ON sp.id = t.spec_id
JOIN public.universities u ON u.id = sp.university_id;
COMMENT ON VIEW staff_read.spec_terms IS '모집요강의 학기별 일정. schedule 에 접수 · 발표 · 등록 날짜가 들어 있다. closed_at 이 있으면 마감된 학기';

CREATE VIEW staff_read.spec_departments AS
SELECT sd.id AS spec_department_id, sd.spec_id, u.name_ko AS university, sd.department_id, d.name_ko AS department,
  sd.kind, sd.info, sd.tuition, sd.scholarships, sd.eligibility, sd.is_active
FROM public.study_spec_departments sd
JOIN public.study_admission_specs sp ON sp.id = sd.spec_id
JOIN public.universities u ON u.id = sp.university_id
LEFT JOIN public.departments d ON d.id = sd.department_id;
COMMENT ON VIEW staff_read.spec_departments IS '모집요강의 학과별 정보(학비 · 장학 · 지원 자격). kind: language 어학당, regular 정규 학과';

CREATE VIEW staff_read.spec_required_documents AS
SELECT si.id AS spec_doc_item_id, si.spec_id, u.name_ko AS university, si.spec_department_id, d.name_ko AS department,
  si.item_key, di.name_ko AS doc_name, di.name_vi AS doc_name_vi, si.required, si.sort_order
FROM public.study_spec_doc_items si
JOIN public.study_admission_specs sp ON sp.id = si.spec_id
JOIN public.universities u ON u.id = sp.university_id
LEFT JOIN public.study_doc_items di ON di.key = si.item_key
LEFT JOIN public.study_spec_departments sd ON sd.id = si.spec_department_id
LEFT JOIN public.departments d ON d.id = sd.department_id;
COMMENT ON VIEW staff_read.spec_required_documents IS '모집요강(학과)마다 내야 하는 서류 항목. required 가 true 면 필수';

CREATE VIEW staff_read.university_form_files AS
SELECT ff.id AS form_file_id, ff.university_id, u.name_ko AS university, ff.department_name,
  ff.name_ko, ff.name_vi, ff.file_name, ff.file_url, ff.mime_type, ff.size_bytes, ff.is_essay, ff.applies_to_terms, ff.uploaded_at
FROM public.study_admission_form_files ff
JOIN public.universities u ON u.id = ff.university_id
WHERE ff.is_current;
COMMENT ON VIEW staff_read.university_form_files IS '대학 양식 파일(입학원서 등) 가운데 지금 쓰는 판. file_url 은 바로 받을 수 있는 다운로드 주소. 학생이 채운 서류가 아니라 빈 양식이다';

REVOKE ALL ON ALL TABLES IN SCHEMA staff_read FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA staff_read TO staff_reader;

-- 적용 전에 권한을 확인한다. 하나라도 어긋나면 전체를 되돌린다.
DO $check$
DECLARE n integer;
BEGIN
 SELECT count(*) INTO n FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace
  WHERE ns.nspname = 'staff_read' AND c.relkind = 'v' AND has_table_privilege('staff_reader', c.oid, 'SELECT');
 IF n <> 12 THEN RAISE EXCEPTION 'staff_reader can read % views, expected 12', n; END IF;
 SELECT count(*) INTO n FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace
  WHERE ns.nspname IN ('public','app_private','auth','storage','vault','cron')
    AND c.relkind IN ('r','v','m','p','f')
    AND has_schema_privilege('staff_reader', ns.oid, 'USAGE') AND has_table_privilege('staff_reader', c.oid, 'SELECT');
 IF n <> 0 THEN RAISE EXCEPTION 'staff_reader can read % relations outside staff_read', n; END IF;
 SELECT count(*) INTO n FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace
  WHERE ns.nspname = 'staff_read' AND (has_table_privilege('anon', c.oid, 'SELECT') OR has_table_privilege('authenticated', c.oid, 'SELECT'));
 IF n <> 0 THEN RAISE EXCEPTION 'anon/authenticated can read % views in staff_read', n; END IF;
 IF has_schema_privilege('staff_reader', 'staff_read', 'CREATE') THEN RAISE EXCEPTION 'staff_reader can create in staff_read'; END IF;
 IF has_table_privilege('staff_reader', 'public.study_managed_students', 'SELECT') OR has_table_privilege('staff_reader', 'public.customers', 'SELECT') OR has_table_privilege('staff_reader', 'public.resumes', 'SELECT')
 THEN RAISE EXCEPTION 'staff_reader can read a protected table'; END IF;
END $check$;

COMMIT;
