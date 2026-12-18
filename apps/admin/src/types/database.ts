/**
 * Glocare 교육생 관리 시스템 — Supabase 데이터베이스 타입
 *
 * 0001_init_schema.sql / 0002_seed_settings_and_status_options.sql 와 1:1 일치.
 * 스키마 변경 시 마이그레이션과 함께 이 파일도 업데이트 할 것.
 *
 * 향후 Supabase CLI 로 자동 생성하려면:
 *   1) https://supabase.com/dashboard/account/tokens 에서 Personal Access Token 발급
 *   2) `SUPABASE_ACCESS_TOKEN=xxx npx supabase gen types typescript \
 *        --project-id oczjvsxmlbuicyhheelc --schema public > src/types/database.ts`
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// =============================================================================
// 도메인 enum/literal
// =============================================================================

export type Gender = "남" | "여";
export type DesiredTime = "주간" | "야간";
export type ProductType = "교육" | "웰컴팩" | "교육+웰컴팩";
export type TerminationReason = "요양보호사 직종변경" | "귀국" | "연락두절";
export type ClassType = "weekday" | "night" | "weekend";
/** class_type → 한글 라벨. 표시용 단일 출처. */
export const CLASS_TYPE_LABEL: Record<ClassType, string> = {
  weekday: "주간",
  night: "야간",
  weekend: "주말",
};
export type ConsultationType = "training_center" | "care_home";
export type CommissionStatus = "pending" | "notified" | "completed";
export type ReservationRefundReason =
  | "중도탈락_매출인식"
  | "교육생환급_공제없음"
  | "소개비_공제"
  | "교육원섭외실패_환불";

// =============================================================================
// Supabase Database 인터페이스
// =============================================================================

export type Database = {
  public: {
    Tables: {
      // -----------------------------------------------------------------------
      status_options: {
        Row: {
          id: string;
          code: string;
          label: string;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          label: string;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["status_options"]["Insert"]>;
        Relationships: [];
      };

      // -----------------------------------------------------------------------
      training_centers: {
        Row: {
          id: string;
          code: string;
          name: string;
          region: string | null;
          address: string | null;
          business_number: string | null;
          director_name: string | null;
          director_phone: string | null;
          contact_person: string | null;
          contact_phone: string | null;
          phone: string | null;
          email: string | null;
          bank_name: string | null;
          bank_account: string | null;
          tuition_fee_2025: number | null;
          tuition_fee_2026: number | null;
          class_hours: string | null;
          naeil_card_eligible: boolean;
          contract_active: boolean;
          partnership_terminated: boolean;
          schedule_update_needed: boolean;
          deduct_reservation_by_default: boolean;
          schedule_on_website: boolean;
          website_url: string | null;
          notes: string | null;
          sms_recipient: "phone" | "director" | "contact" | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          region?: string | null;
          address?: string | null;
          business_number?: string | null;
          director_name?: string | null;
          director_phone?: string | null;
          contact_person?: string | null;
          contact_phone?: string | null;
          phone?: string | null;
          email?: string | null;
          bank_name?: string | null;
          bank_account?: string | null;
          tuition_fee_2025?: number | null;
          tuition_fee_2026?: number | null;
          class_hours?: string | null;
          naeil_card_eligible?: boolean;
          contract_active?: boolean;
          partnership_terminated?: boolean;
          schedule_update_needed?: boolean;
          deduct_reservation_by_default?: boolean;
          schedule_on_website?: boolean;
          website_url?: string | null;
          notes?: string | null;
          sms_recipient?: "phone" | "director" | "contact" | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["training_centers"]["Insert"]>;
        Relationships: [];
      };

      // -----------------------------------------------------------------------
      training_classes: {
        Row: {
          id: string;
          training_center_id: string;
          year: number;
          month: number;
          class_type: ClassType;
          start_date: string | null;
          end_date: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          training_center_id: string;
          year: number;
          month: number;
          class_type: ClassType;
          start_date?: string | null;
          end_date?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["training_classes"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "training_classes_training_center_id_fkey";
            columns: ["training_center_id"];
            referencedRelation: "training_centers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      care_homes: {
        Row: {
          id: string;
          code: string;
          name: string;
          region: string | null;
          address: string | null;
          director_name: string | null;
          director_phone: string | null;
          phone: string | null;
          contact_person: string | null;
          contact_phone: string | null;
          bed_capacity: string | null;
          partnership_notes: string | null;
          partnership_terminated: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          region?: string | null;
          address?: string | null;
          director_name?: string | null;
          director_phone?: string | null;
          phone?: string | null;
          contact_person?: string | null;
          contact_phone?: string | null;
          bed_capacity?: string | null;
          partnership_notes?: string | null;
          partnership_terminated?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["care_homes"]["Insert"]>;
        Relationships: [];
      };

      // -----------------------------------------------------------------------
      customers: {
        Row: {
          id: string;
          code: string;
          legacy_status: string | null;
          name_vi: string | null;
          name_kr: string | null;
          address: string | null;
          gender: Gender | null;
          birth_year: number | null;
          phone: string | null;
          email: string | null;
          visa_type: string | null;
          topik_level: string | null;
          stay_remaining: string | null;
          desired_period: string | null;
          desired_time: DesiredTime | null;
          desired_region: string | null;
          training_center_id: string | null;
          training_class_id: string | null;
          care_home_id: string | null;
          class_start_date: string | null;
          class_end_date: string | null;
          work_start_date: string | null;
          work_end_date: string | null;
          visa_change_application_date: string | null;
          visa_change_date: string | null;
          interview_date: string | null;
          product_type: ProductType | null;
          is_waiting: boolean;
          recontact_date: string | null;
          waiting_memo: string | null;
          termination_reason: TerminationReason | null;
          bank_name: string | null;
          bank_account: string | null;
          auth_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          legacy_status?: string | null;
          name_vi?: string | null;
          name_kr?: string | null;
          address?: string | null;
          gender?: Gender | null;
          birth_year?: number | null;
          phone?: string | null;
          email?: string | null;
          visa_type?: string | null;
          topik_level?: string | null;
          stay_remaining?: string | null;
          desired_period?: string | null;
          desired_time?: DesiredTime | null;
          desired_region?: string | null;
          training_center_id?: string | null;
          training_class_id?: string | null;
          care_home_id?: string | null;
          class_start_date?: string | null;
          class_end_date?: string | null;
          work_start_date?: string | null;
          work_end_date?: string | null;
          visa_change_application_date?: string | null;
          visa_change_date?: string | null;
          interview_date?: string | null;
          product_type?: ProductType | null;
          is_waiting?: boolean;
          recontact_date?: string | null;
          waiting_memo?: string | null;
          termination_reason?: TerminationReason | null;
          bank_name?: string | null;
          bank_account?: string | null;
          auth_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customers"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "customers_training_center_id_fkey";
            columns: ["training_center_id"];
            referencedRelation: "training_centers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "customers_training_class_id_fkey";
            columns: ["training_class_id"];
            referencedRelation: "training_classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "customers_care_home_id_fkey";
            columns: ["care_home_id"];
            referencedRelation: "care_homes";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      customer_statuses: {
        Row: {
          customer_id: string;
          intake_abandoned: boolean;
          intake_confirmed: boolean;
          study_abroad_consultation: boolean;
          training_center_finding: boolean;
          class_schedule_confirmation_needed: boolean;
          training_reservation_abandoned: boolean;
          class_intake_sms_sent: boolean;
          certificate_acquired: boolean;
          training_dropped: boolean;
          welcome_pack_abandoned: boolean;
          health_check_completed: boolean;
          care_home_finding: boolean;
          resume_sent: boolean;
          interview_passed: boolean;
          intake_persuading: boolean;
          updated_at: string;
        };
        Insert: {
          customer_id: string;
          intake_abandoned?: boolean;
          intake_confirmed?: boolean;
          intake_persuading?: boolean;
          study_abroad_consultation?: boolean;
          training_center_finding?: boolean;
          class_schedule_confirmation_needed?: boolean;
          training_reservation_abandoned?: boolean;
          class_intake_sms_sent?: boolean;
          certificate_acquired?: boolean;
          training_dropped?: boolean;
          welcome_pack_abandoned?: boolean;
          health_check_completed?: boolean;
          care_home_finding?: boolean;
          resume_sent?: boolean;
          interview_passed?: boolean;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["customer_statuses"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "customer_statuses_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      customer_consultations: {
        Row: {
          id: string;
          customer_id: string;
          consultation_type: ConsultationType;
          content_vi: string | null;
          content_kr: string | null;
          tags: string[];
          author_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          consultation_type: ConsultationType;
          content_vi?: string | null;
          content_kr?: string | null;
          tags?: string[];
          author_id?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["customer_consultations"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "customer_consultations_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      reservation_payments: {
        Row: {
          id: string;
          customer_id: string;
          amount: number;
          payment_date: string | null;
          refund_amount: number;
          refund_date: string | null;
          refund_reason: ReservationRefundReason | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          amount: number;
          payment_date?: string | null;
          refund_amount?: number;
          refund_date?: string | null;
          refund_reason?: ReservationRefundReason | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["reservation_payments"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "reservation_payments_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      commission_payments: {
        Row: {
          id: string;
          customer_id: string;
          training_center_id: string;
          settlement_month: string; // YYYY-MM-01
          total_amount: number; // 수강료 × 25%
          deduction_amount: number; // 공제된 교육 예약금
          // 0011/0019: confirmed=정산 확정(발송 대기) / completed=수금 완료 / abandoned=수금 포기
          status: "confirmed" | "completed" | "abandoned";
          completed_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          training_center_id: string;
          settlement_month: string;
          total_amount: number;
          deduction_amount?: number;
          status?: "confirmed" | "completed" | "abandoned";
          completed_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["commission_payments"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "commission_payments_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commission_payments_training_center_id_fkey";
            columns: ["training_center_id"];
            referencedRelation: "training_centers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      event_payments: {
        Row: {
          id: string;
          customer_id: string;
          event_type: string;
          amount: number;
          gift_type: string | null;
          friend_customer_id: string | null;
          gift_given: boolean;
          gift_given_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          event_type: string;
          amount?: number;
          gift_type?: string | null;
          friend_customer_id?: string | null;
          gift_given?: boolean;
          gift_given_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["event_payments"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "event_payments_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_payments_friend_customer_id_fkey";
            columns: ["friend_customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      welcome_pack_payments: {
        Row: {
          id: string;
          customer_id: string;
          total_price: number;
          discount_amount: number;
          final_amount: number;
          reservation_amount: number;
          reservation_date: string | null;
          interim_amount: number;
          interim_date: string | null;
          balance_amount: number;
          balance_date: string | null;
          installment4_amount: number;
          installment4_date: string | null;
          installment5_amount: number;
          installment5_date: string | null;
          notes: string | null;
          sales_reported: boolean;
          sales_reported_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          total_price?: number;
          discount_amount?: number;
          // final_amount는 generated column
          reservation_amount?: number;
          reservation_date?: string | null;
          interim_amount?: number;
          interim_date?: string | null;
          balance_amount?: number;
          balance_date?: string | null;
          installment4_amount?: number;
          installment4_date?: string | null;
          installment5_amount?: number;
          installment5_date?: string | null;
          notes?: string | null;
          sales_reported?: boolean;
          sales_reported_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["welcome_pack_payments"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "welcome_pack_payments_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      customer_reminders: {
        Row: {
          id: string;
          customer_id: string;
          remind_date: string; // YYYY-MM-DD
          content: string;
          completed: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          remind_date: string;
          content: string;
          completed?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["customer_reminders"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "customer_reminders_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      resume_drafts: {
        Row: {
          id: string;
          customer_id: string;
          token: string;
          expires_at: string;
          submitted_at: string | null;
          data: Json;
          resume_content: Json | null;
          photo_path: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          token: string;
          expires_at: string;
          submitted_at?: string | null;
          data?: Json;
          resume_content?: Json | null;
          photo_path?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["resume_drafts"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "resume_drafts_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      file_share_links: {
        Row: {
          id: string;
          code: string;
          kind: string;
          storage_path: string;
          file_name: string;
          training_center_id: string | null;
          settlement_month: string | null;
          expires_at: string;
          revoked_at: string | null;
          download_count: number;
          last_downloaded_at: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          kind?: string;
          storage_path: string;
          file_name: string;
          training_center_id?: string | null;
          settlement_month?: string | null;
          expires_at: string;
          revoked_at?: string | null;
          download_count?: number;
          last_downloaded_at?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["file_share_links"]["Insert"]
        >;
        Relationships: [];
      };

      // -----------------------------------------------------------------------
      auto_sms_rules: {
        Row: {
          id: string;
          name: string;
          title: string | null;
          anchor_field: string;
          offset_days: number;
          send_time: string | null;
          body: string;
          image_path: string | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          title?: string | null;
          anchor_field: string;
          offset_days?: number;
          send_time?: string | null;
          body: string;
          image_path?: string | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["auto_sms_rules"]["Insert"]>;
        Relationships: [];
      };

      // -----------------------------------------------------------------------
      auto_sms_sends: {
        Row: {
          id: string;
          rule_id: string;
          customer_id: string;
          due_at: string;
          status: string;
          error: string | null;
          sent_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          rule_id: string;
          customer_id: string;
          due_at: string;
          status?: string;
          error?: string | null;
          sent_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["auto_sms_sends"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "auto_sms_sends_rule_id_fkey";
            columns: ["rule_id"];
            referencedRelation: "auto_sms_rules";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "auto_sms_sends_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      sms_messages: {
        Row: {
          id: string;
          message_type: string;
          target_customer_id: string | null;
          target_center_id: string | null;
          content: string;
          sent_at: string;
          sent_by: string | null;
        };
        Insert: {
          id?: string;
          message_type: string;
          target_customer_id?: string | null;
          target_center_id?: string | null;
          content: string;
          sent_at?: string;
          sent_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["sms_messages"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "sms_messages_target_customer_id_fkey";
            columns: ["target_customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_messages_target_center_id_fkey";
            columns: ["target_center_id"];
            referencedRelation: "training_centers";
            referencedColumns: ["id"];
          }
        ];
      };

      // -----------------------------------------------------------------------
      system_settings: {
        Row: {
          key: string;
          value: Json;
          description: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          key: string;
          value: Json;
          description?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["system_settings"]["Insert"]>;
        Relationships: [];
      };

      // =====================================================================
      // 유학 도메인 (0009)
      // =====================================================================
      universities: {
        Row: {
          id: number;
          active: boolean;
          name_ko: string;
          name_vi: string | null;
          region_ko: string | null;
          region_vi: string | null;
          logo_url: string | null;
          photo_url: string | null;
          website_url: string | null;
          desc_ko: string | null;
          desc_vi: string | null;
          class_days_ko: string | null;
          class_days_vi: string | null;
          transport_bus: boolean;
          transport_subway: boolean;
          transport_train: boolean;
          transport_desc_ko: string | null;
          transport_desc_vi: string | null;
          dormitory: boolean;
          dormitory_desc_ko: string | null;
          dormitory_desc_vi: string | null;
          feature_transport: boolean;
          feature_parttime: boolean;
          feature_housing: boolean;
          feature_dormitory: boolean;
          strengths: string | null;
          tags_ko: string | null;
          tags_vi: string | null;
          categories: string | null;
          emoji: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          active?: boolean;
          name_ko: string;
          name_vi?: string | null;
          region_ko?: string | null;
          region_vi?: string | null;
          logo_url?: string | null;
          photo_url?: string | null;
          website_url?: string | null;
          desc_ko?: string | null;
          desc_vi?: string | null;
          class_days_ko?: string | null;
          class_days_vi?: string | null;
          transport_bus?: boolean;
          transport_subway?: boolean;
          transport_train?: boolean;
          transport_desc_ko?: string | null;
          transport_desc_vi?: string | null;
          dormitory?: boolean;
          dormitory_desc_ko?: string | null;
          dormitory_desc_vi?: string | null;
          feature_transport?: boolean;
          feature_parttime?: boolean;
          feature_housing?: boolean;
          feature_dormitory?: boolean;
          strengths?: string | null;
          tags_ko?: string | null;
          tags_vi?: string | null;
          categories?: string | null;
          emoji?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["universities"]["Insert"]>;
        Relationships: [];
      };

      departments: {
        Row: {
          id: number;
          university_id: number;
          active: boolean;
          icon: string | null;
          name_ko: string;
          name_vi: string | null;
          category: string | null;
          degree_years: number | null;
          tuition_ko: string | null;
          tuition_vi: string | null;
          scholarship_ko: string | null;
          scholarship_vi: string | null;
          dept_url: string | null;
          badge: string | null;
          case_ids: string | null;
          course: string | null;
          study_period: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          university_id: number;
          active?: boolean;
          icon?: string | null;
          name_ko: string;
          name_vi?: string | null;
          category?: string | null;
          degree_years?: number | null;
          tuition_ko?: string | null;
          tuition_vi?: string | null;
          scholarship_ko?: string | null;
          scholarship_vi?: string | null;
          dept_url?: string | null;
          badge?: string | null;
          case_ids?: string | null;
          course?: string | null;
          study_period?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["departments"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "departments_university_id_fkey";
            columns: ["university_id"];
            referencedRelation: "universities";
            referencedColumns: ["id"];
          }
        ];
      };

      study_centers: {
        Row: {
          id: number;
          active: boolean;
          flag: string | null;
          name_ko: string | null;
          name_vi: string;
          city_ko: string | null;
          city_vi: string | null;
          address: string | null;
          phone: string | null;
          email: string | null;
          desc_ko: string | null;
          desc_vi: string | null;
          students_ko: string | null;
          students_vi: string | null;
          years_ko: string | null;
          years_vi: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          active?: boolean;
          flag?: string | null;
          name_ko?: string | null;
          name_vi: string;
          city_ko?: string | null;
          city_vi?: string | null;
          address?: string | null;
          phone?: string | null;
          email?: string | null;
          desc_ko?: string | null;
          desc_vi?: string | null;
          students_ko?: string | null;
          students_vi?: string | null;
          years_ko?: string | null;
          years_vi?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["study_centers"]["Insert"]>;
        Relationships: [];
      };

      study_cases: {
        Row: {
          id: number;
          active: boolean;
          tiktok_url: string | null;
          tiktok_thumb: string | null;
          /** 노출 위치: '1'/'2'/... (Hero 영역 순서) | 'N' (Cases 그리드) */
          hero: string;
          category_ko: string | null;
          category_vi: string | null;
          title_ko: string | null;
          title_vi: string | null;
          desc_ko: string | null;
          desc_vi: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          active?: boolean;
          tiktok_url?: string | null;
          tiktok_thumb?: string | null;
          hero?: string;
          category_ko?: string | null;
          category_vi?: string | null;
          title_ko?: string | null;
          title_vi?: string | null;
          desc_ko?: string | null;
          desc_vi?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["study_cases"]["Insert"]>;
        Relationships: [];
      };

      study_contacts: {
        Row: {
          id: number;
          submitted_at: string;
          name: string | null;
          phone: string | null;
          email: string | null;
          age: number | null;
          dept: string | null;
          center: string | null;
          recruiting: string | null;
          message: string | null;
          status: "미확인" | "연락완료" | "등록완료";
          memo: string | null;
        };
        Insert: {
          id?: number;
          submitted_at?: string;
          name?: string | null;
          phone?: string | null;
          email?: string | null;
          age?: number | null;
          dept?: string | null;
          center?: string | null;
          recruiting?: string | null;
          message?: string | null;
          status?: "미확인" | "연락완료" | "등록완료";
          memo?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["study_contacts"]["Insert"]>;
        Relationships: [];
      };

      study_channels: {
        Row: {
          id: number;
          active: boolean;
          type: string | null;
          icon: string | null;
          name_ko: string | null;
          name_vi: string | null;
          desc_ko: string | null;
          desc_vi: string | null;
          handle: string | null;
          url: string | null;
          sort_order: number;
          memo: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          active?: boolean;
          type?: string | null;
          icon?: string | null;
          name_ko?: string | null;
          name_vi?: string | null;
          desc_ko?: string | null;
          desc_vi?: string | null;
          handle?: string | null;
          url?: string | null;
          sort_order?: number;
          memo?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["study_channels"]["Insert"]>;
        Relationships: [];
      };

      study_insurance_claims: {
        Row: {
          id: number;
          submitted_at: string;
          name: string | null;
          alien_no: string | null;
          zalo: string | null;
          marketing: string | null;
          status: "미확인" | "연락완료" | "등록완료";
          memo: string | null;
        };
        Insert: {
          id?: number;
          submitted_at?: string;
          name?: string | null;
          alien_no?: string | null;
          zalo?: string | null;
          marketing?: string | null;
          status?: "미확인" | "연락완료" | "등록완료";
          memo?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["study_insurance_claims"]["Insert"]>;
        Relationships: [];
      };

      // ---------------------------------------------------------------------
      // 가격·정산 (B3)
      // ---------------------------------------------------------------------
      study_pricing_plans: {
        Row: {
          id: string;
          name: string;
          model: "per_student" | "monthly" | "percentage" | "hybrid";
          currency: string;
          per_student_fee: number | null;
          monthly_fee: number | null;
          percentage_rate: number | null;
          percentage_basis: "tuition" | "total_paid" | null;
          hybrid_params: unknown | null;
          notes: string | null;
          is_active: boolean;
          effective_from: string | null;
          effective_to: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          model: "per_student" | "monthly" | "percentage" | "hybrid";
          currency?: string;
          per_student_fee?: number | null;
          monthly_fee?: number | null;
          percentage_rate?: number | null;
          percentage_basis?: "tuition" | "total_paid" | null;
          hybrid_params?: unknown | null;
          notes?: string | null;
          is_active?: boolean;
          effective_from?: string | null;
          effective_to?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_pricing_plans"]["Insert"]
        >;
        Relationships: [];
      };

      study_center_orgs: {
        Row: {
          id: string;
          name_vi: string;
          name_ko: string | null;
          country: string;
          tax_id: string | null;
          status: "pending" | "active" | "suspended" | "closed";
          pricing_plan_id: string | null;
          settlement_currency: string;
          contact_info: unknown | null;
          study_center_id: number | null;
          created_at: string;
          updated_at: string;
          activated_at: string | null;
          deactivated_at: string | null;
        };
        Insert: {
          id?: string;
          name_vi: string;
          name_ko?: string | null;
          country?: string;
          tax_id?: string | null;
          status?: "pending" | "active" | "suspended" | "closed";
          pricing_plan_id?: string | null;
          settlement_currency?: string;
          contact_info?: unknown | null;
          study_center_id?: number | null;
          created_at?: string;
          updated_at?: string;
          activated_at?: string | null;
          deactivated_at?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_center_orgs"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_center_orgs_pricing_plan_id_fkey";
            columns: ["pricing_plan_id"];
            referencedRelation: "study_pricing_plans";
            referencedColumns: ["id"];
          }
        ];
      };

      study_center_users: {
        Row: {
          id: string;
          org_id: string;
          auth_user_id: string;
          email: string;
          name: string;
          role: "admin" | "user";
          status: "active" | "suspended";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          auth_user_id: string;
          email: string;
          name: string;
          role?: "admin" | "user";
          status?: "active" | "suspended";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_center_users"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_center_users_org_id_fkey";
            columns: ["org_id"];
            referencedRelation: "study_center_orgs";
            referencedColumns: ["id"];
          }
        ];
      };

      study_managed_students: {
        Row: {
          id: string;
          org_id: string | null;
          auth_user_id: string | null;
          source: "center" | "self";
          name: string;
          dob: string | null;
          passport_no_encrypted: string | null;
          phone: string | null;
          email: string | null;
          topik_level: string | null;
          current_visa: string | null;
          location: string | null;
          notes: string | null;
          /** 어드민이 학생을 종료한 시각. null = 종료 아님. 0082 */
          closed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          closed_at?: string | null;
          org_id?: string | null;
          auth_user_id?: string | null;
          source?: "center" | "self";
          name: string;
          dob?: string | null;
          passport_no_encrypted?: string | null;
          phone?: string | null;
          email?: string | null;
          topik_level?: string | null;
          current_visa?: string | null;
          location?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_managed_students"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_managed_students_org_id_fkey";
            columns: ["org_id"];
            referencedRelation: "study_center_orgs";
            referencedColumns: ["id"];
          }
        ];
      };

      /** 유학생 정산 — 학생당 1줄. 예약금 · 잔금 · 대행비 · 매출의 금액(원)과 날짜. 0087, KAN-137 */
      study_student_settlements: {
        Row: {
          student_id: string;
          deposit_amount: number;
          deposit_date: string | null;
          balance_amount: number;
          balance_date: string | null;
          agency_fee_amount: number;
          agency_fee_date: string | null;
          revenue_amount: number;
          revenue_date: string | null;
          memo: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          student_id: string;
          deposit_amount?: number;
          deposit_date?: string | null;
          balance_amount?: number;
          balance_date?: string | null;
          agency_fee_amount?: number;
          agency_fee_date?: string | null;
          revenue_amount?: number;
          revenue_date?: string | null;
          memo?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_student_settlements"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_student_settlements_student_id_fkey";
            columns: ["student_id"];
            referencedRelation: "study_managed_students";
            referencedColumns: ["id"];
          }
        ];
      };

      study_university_requests: {
        Row: {
          id: string;
          student_id: string | null;
          requested_by: string | null;
          university_name: string;
          university_url: string | null;
          note: string | null;
          status: "pending" | "added" | "rejected";
          resolved_university_id: number | null;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_id?: string | null;
          requested_by?: string | null;
          university_name: string;
          university_url?: string | null;
          note?: string | null;
          status?: "pending" | "added" | "rejected";
          resolved_university_id?: number | null;
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_university_requests"]["Insert"]
        >;
        Relationships: [];
      };

      study_applications: {
        Row: {
          id: string;
          student_id: string;
          admission_spec_id: string;
          offering_id: string | null;
          selected_language: string | null;
          target_department_id: number | null;
          target_department_label: string | null;
          term: string | null;
          priority: number | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          admission_spec_id: string;
          offering_id?: string | null;
          selected_language?: string | null;
          target_department_id?: number | null;
          target_department_label?: string | null;
          term?: string | null;
          priority?: number | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_applications"]["Insert"]
        >;
        Relationships: [];
      };

      study_issuance_pricing: {
        Row: {
          id: string;
          std_key: string | null;
          label_ko: string;
          notarization: string;
          unit_price: number;
          proxy_unavailable_surcharge: number;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          std_key?: string | null;
          label_ko: string;
          notarization?: string;
          unit_price?: number;
          proxy_unavailable_surcharge?: number;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_issuance_pricing"]["Insert"]
        >;
        Relationships: [];
      };

      study_issuance_orders: {
        Row: {
          id: string;
          student_id: string;
          university_id: number | null;
          status: string;
          subtotal: number;
          payment_transaction_id: string | null;
          toss_order_id: string | null;
          paid_at: string | null;
          contact_snapshot: unknown | null;
          info_completed_at: string | null;
          manager_note: string | null;
          eta_date: string | null;
          result_pdf_path: string | null;
          shipped_at: string | null;
          cancelled_at: string | null;
          cancel_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          university_id?: number | null;
          status?: string;
          subtotal?: number;
          paid_at?: string | null;
          manager_note?: string | null;
          eta_date?: string | null;
          result_pdf_path?: string | null;
          shipped_at?: string | null;
          cancelled_at?: string | null;
          cancel_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_issuance_orders"]["Insert"]
        >;
        Relationships: [];
      };

      study_issuance_order_items: {
        Row: {
          id: string;
          order_id: string;
          pricing_id: string | null;
          label_ko: string;
          notarization: string;
          unit_price: number;
          proxy_surcharge: number;
          qty: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          pricing_id?: string | null;
          label_ko: string;
          notarization?: string;
          unit_price?: number;
          proxy_surcharge?: number;
          qty?: number;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_issuance_order_items"]["Insert"]
        >;
        Relationships: [];
      };

      study_student_submission_files: {
        Row: {
          id: string;
          student_id: string;
          submission_id: string | null;
          doc_key: string | null;
          file_path: string;
          file_name: string;
          size_bytes: number | null;
          mime_type: string | null;
          uploaded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          submission_id?: string | null;
          doc_key?: string | null;
          file_path: string;
          file_name: string;
          size_bytes?: number | null;
          mime_type?: string | null;
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_student_submission_files"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_student_submission_files_student_id_fkey";
            columns: ["student_id"];
            referencedRelation: "study_managed_students";
            referencedColumns: ["id"];
          }
        ];
      };

      study_student_final_docs: {
        Row: {
          id: string;
          student_id: string;
          form_file_id: string;
          application_id: string;
          doc_name: string;
          file_path: string;
          file_name: string;
          size_bytes: number | null;
          finalized_by: string | null;
          finalized_at: string;
          submitted_by: string | null;
          submitted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          form_file_id: string;
          application_id: string;
          doc_name: string;
          file_path: string;
          file_name: string;
          size_bytes?: number | null;
          finalized_by?: string | null;
          finalized_at?: string;
          submitted_by?: string | null;
          submitted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_student_final_docs"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_student_final_docs_student_id_fkey";
            columns: ["student_id"];
            referencedRelation: "study_managed_students";
            referencedColumns: ["id"];
          }
        ];
      };

      study_invoices: {
        Row: {
          id: string;
          org_id: string;
          period_start: string;
          period_end: string;
          line_items: unknown;
          total_amount: number;
          currency: string;
          status: "draft" | "sent" | "paid" | "cancelled";
          tax_invoice_url: string | null;
          created_at: string;
          updated_at: string;
          sent_at: string | null;
          paid_at: string | null;
        };
        Insert: {
          id?: string;
          org_id: string;
          period_start: string;
          period_end: string;
          line_items?: unknown;
          total_amount: number;
          currency?: string;
          status?: "draft" | "sent" | "paid" | "cancelled";
          tax_invoice_url?: string | null;
          created_at?: string;
          updated_at?: string;
          sent_at?: string | null;
          paid_at?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_invoices"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_invoices_org_id_fkey";
            columns: ["org_id"];
            referencedRelation: "study_center_orgs";
            referencedColumns: ["id"];
          }
        ];
      };

      study_settlements: {
        Row: {
          id: string;
          invoice_id: string;
          amount: number;
          currency: string;
          received_at: string;
          bank_reference: string | null;
          attached_proof_url: string | null;
          matched_by_admin: string | null;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_id: string;
          amount: number;
          currency?: string;
          received_at: string;
          bank_reference?: string | null;
          attached_proof_url?: string | null;
          matched_by_admin?: string | null;
          note?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_settlements"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_settlements_invoice_id_fkey";
            columns: ["invoice_id"];
            referencedRelation: "study_invoices";
            referencedColumns: ["id"];
          }
        ];
      };

      // ---------------------------------------------------------------------
      // 표준 데이터 타입 카탈로그 (B4-2)
      // ---------------------------------------------------------------------
      study_student_data_types: {
        Row: {
          id: string;
          key: string;
          label_ko: string;
          label_vi: string;
          category:
            | "identity"
            | "education"
            | "family"
            | "financial"
            | "language"
            | "contact"
            | "career"
            | "essay"
            | "document"
            | "other";
          input_type:
            | "text"
            | "long_text"
            | "date"
            | "number"
            | "select"
            | "multi_select"
            | "file"
            | "boolean"
            | "signature";
          options: Array<{ value: string; label_ko: string; label_vi: string }> | null;
          hint_ko: string | null;
          hint_vi: string | null;
          is_essay_basis: boolean;
          is_default_required: boolean;
          sort_order: number;
          is_active: boolean;
          scope: "university_info" | "document_fill";
          aliases: string[];
          /** 0058: 작성서류(학교 양식에 채워 제출) 여부. false=발급서류 */
          is_form_doc: boolean;
          /** 연결성: 독립 | 참조(선택 기반 파생) */
          link_type: "independent" | "reference";
          is_derived: boolean;
          derived_role: string | null;
          derived_from: { selector: string; map: Record<string, string> } | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          label_ko: string;
          label_vi: string;
          category:
            | "identity"
            | "education"
            | "family"
            | "financial"
            | "language"
            | "contact"
            | "career"
            | "essay"
            | "document"
            | "other";
          input_type:
            | "text"
            | "long_text"
            | "date"
            | "number"
            | "select"
            | "multi_select"
            | "file"
            | "boolean"
            | "signature";
          options?: Array<{ value: string; label_ko: string; label_vi: string }> | null;
          hint_ko?: string | null;
          hint_vi?: string | null;
          is_essay_basis?: boolean;
          is_default_required?: boolean;
          sort_order?: number;
          is_active?: boolean;
          scope?: "university_info" | "document_fill";
          aliases?: string[];
          is_form_doc?: boolean;
          link_type?: "independent" | "reference";
          is_derived?: boolean;
          derived_role?: string | null;
          derived_from?: { selector: string; map: Record<string, string> } | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_student_data_types"]["Insert"]
        >;
        Relationships: [];
      };

      // ---------------------------------------------------------------------
      // 학생별 표준데이터 값 (B4-4) — 삭제 안전장치 집계용
      // ---------------------------------------------------------------------
      study_student_data_values: {
        Row: {
          id: string;
          student_id: string;
          data_type_key: string;
          value: unknown;
          filled_by: string | null;
          filled_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          data_type_key: string;
          value: unknown;
          filled_by?: string | null;
          filled_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_student_data_values"]["Insert"]
        >;
        Relationships: [];
      };

      // ---------------------------------------------------------------------
      // 학생 작문 결과 (B4-5)
      // ---------------------------------------------------------------------
      study_student_essay_drafts: {
        Row: {
          id: string;
          student_id: string;
          form_file_id: string;
          question_index: number;
          question_ko: string;
          basis_data_keys: string[];
          generated_text: string | null;
          generated_at: string | null;
          generation_model: string | null;
          generation_usage: unknown | null;
          edited_text: string | null;
          edited_at: string | null;
          edited_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          form_file_id: string;
          question_index: number;
          question_ko: string;
          basis_data_keys?: string[];
          generated_text?: string | null;
          generated_at?: string | null;
          generation_model?: string | null;
          generation_usage?: unknown | null;
          edited_text?: string | null;
          edited_at?: string | null;
          edited_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_student_essay_drafts"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_student_essay_drafts_student_id_fkey";
            columns: ["student_id"];
            referencedRelation: "study_managed_students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_student_essay_drafts_form_file_id_fkey";
            columns: ["form_file_id"];
            referencedRelation: "study_admission_form_files";
            referencedColumns: ["id"];
          }
        ];
      };

      // ---------------------------------------------------------------------
      // 모집요강 양식 파일 (B4-1)
      // ---------------------------------------------------------------------
      study_admission_form_files: {
        Row: {
          id: string;
          university_id: number;
          department_name: string | null;
          key:
            | "application_form"
            | "self_intro"
            | "study_plan"
            | "financial_pledge_form"
            | "privacy_consent"
            | "academic_record_release"
            | "recommendation_letter"
            | "health_certificate"
            | "other";
          name_ko: string;
          /** 0085 — 모집요강 PDF 베트남어판 양식 이름 */
          name_vi: string | null;
          file_url: string;
          file_name: string;
          size_bytes: number | null;
          mime_type: string | null;
          is_current: boolean;
          superseded_by: string | null;
          uploaded_by: string | null;
          uploaded_at: string;
          notes: string | null;
          required_data_type_keys: string[];
          applies_to_terms: string[];
          applies_to_department_ids: number[];
          spec_department_id: string | null;
          essay_questions: Array<{
            question_ko: string;
            question_vi?: string;
            max_chars?: number;
            basis_data_type_keys: string[];
            sub_questions?: Array<{
              question_ko: string;
              question_vi: string;
              hint_vi?: string;
              data_type_key?: string;
            }>;
          }>;
          field_overlays: Array<{
            key: string;
            page: number;
            x: number;
            y: number;
            w?: number;
            h?: number;
            size?: number;
            maxWidth?: number;
            kind?: "text" | "image" | "signature" | "check";
            source?: "student" | "input" | "static";
            dataKey?: string;
            inputLabel?: string;
            inputType?: "date" | "text";
            staticText?: string;
            datePart?: "year" | "month" | "day";
            matchValue?: string;
          }>;
          label_mapping: Record<string, string>;
          slot_mapping: Record<string, string>;
          is_essay: boolean;
          essay_sections: Array<{
            id: string;
            label: string;
            prompt: string;
            basis_keys: string[];
          }>;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          university_id: number;
          department_name?: string | null;
          key:
            | "application_form"
            | "self_intro"
            | "study_plan"
            | "financial_pledge_form"
            | "privacy_consent"
            | "academic_record_release"
            | "recommendation_letter"
            | "health_certificate"
            | "other";
          name_ko: string;
          name_vi?: string | null;
          file_url: string;
          file_name: string;
          size_bytes?: number | null;
          mime_type?: string | null;
          is_current?: boolean;
          superseded_by?: string | null;
          uploaded_by?: string | null;
          uploaded_at?: string;
          notes?: string | null;
          required_data_type_keys?: string[];
          applies_to_terms?: string[];
          applies_to_department_ids?: number[];
          spec_department_id?: string | null;
          essay_questions?: Array<{
            question_ko: string;
            question_vi?: string;
            max_chars?: number;
            basis_data_type_keys: string[];
            sub_questions?: Array<{
              question_ko: string;
              question_vi: string;
              hint_vi?: string;
              data_type_key?: string;
            }>;
          }>;
          field_overlays?: Array<{
            key: string;
            page: number;
            x: number;
            y: number;
            w?: number;
            h?: number;
            size?: number;
            maxWidth?: number;
            kind?: "text" | "image" | "signature" | "check";
            source?: "student" | "input" | "static";
            dataKey?: string;
            inputLabel?: string;
            inputType?: "date" | "text";
            staticText?: string;
            datePart?: "year" | "month" | "day";
            matchValue?: string;
          }>;
          label_mapping?: Record<string, string>;
          slot_mapping?: Record<string, string>;
          is_essay?: boolean;
          essay_sections?: Array<{
            id: string;
            label: string;
            prompt: string;
            basis_keys: string[];
          }>;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_admission_form_files"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_admission_form_files_university_id_fkey";
            columns: ["university_id"];
            referencedRelation: "universities";
            referencedColumns: ["id"];
          }
        ];
      };

      // ---------------------------------------------------------------------
      // 직접제출 서류 (B5) — 글로케어가 샘플이미지+발급요건 관리
      // ---------------------------------------------------------------------
      // ---------------------------------------------------------------------
      // 모집 (C1) — 큐레이션 단위: 대학 × 학과 × 학기 + 학기별 모집수
      // ---------------------------------------------------------------------
      study_offerings: {
        Row: {
          id: string;
          university_id: number;
          department_id: number;
          term: string;
          intake_quota: number | null; // 글로케어 인원 — published 시 필수
          total_quota: number | null; // 학교 전체 정원 (0069)
          available_languages: ("korean" | "english" | "other")[];
          location_options: ("domestic" | "overseas")[];
          status: "draft" | "published" | "closed" | "archived";
          source_spec_id: string | null;
          sort_order: number;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          university_id: number;
          department_id: number;
          term: string;
          intake_quota?: number | null;
          total_quota?: number | null;
          available_languages?: ("korean" | "english" | "other")[];
          location_options?: ("domestic" | "overseas")[];
          status?: "draft" | "published" | "closed" | "archived";
          source_spec_id?: string | null;
          sort_order?: number;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_offerings"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_offerings_university_id_fkey";
            columns: ["university_id"];
            referencedRelation: "universities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_offerings_department_id_fkey";
            columns: ["department_id"];
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_offerings_source_spec_id_fkey";
            columns: ["source_spec_id"];
            referencedRelation: "study_admission_specs";
            referencedColumns: ["id"];
          }
        ];
      };

      study_required_submissions: {
        Row: {
          id: string;
          university_id: number | null; // NULL = 공용(전체 대학 공통)
          base_submission_id: string | null; // 대학별 세부 = 공용 마스터 참조
          department_id: number | null;
          name_ko: string;
          name_vi: string | null;
          std_key: string | null; // 표준 문서 카탈로그(study_student_data_types.key, category=document) 정본 키
          target_person: "self" | "father" | "mother" | "other" | null;
          target_person_note: string | null;
          sample_image_url: string | null;
          issuance_requirements: {
            issuer?: string;
            validity_days?: number;
            lead_time_days?: number;
            needs_notarization?: boolean;
            needs_translation?: boolean;
            notes?: string;
          };
          required_data_type_keys: string[];
          aliases: string[];
          applies_to_languages: ("korean" | "english" | "other")[];
          applies_to_locations: ("domestic" | "overseas")[];
          sort_order: number;
          is_active: boolean;
          status: "draft" | "approved" | "archived";
          source_spec_id: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          university_id?: number | null;
          base_submission_id?: string | null;
          department_id?: number | null;
          name_ko: string;
          name_vi?: string | null;
          std_key?: string | null;
          applies_to_languages?: ("korean" | "english" | "other")[];
          applies_to_locations?: ("domestic" | "overseas")[];
          target_person?: "self" | "father" | "mother" | "other" | null;
          target_person_note?: string | null;
          sample_image_url?: string | null;
          issuance_requirements?: {
            issuer?: string;
            validity_days?: number;
            lead_time_days?: number;
            needs_notarization?: boolean;
            needs_translation?: boolean;
            notes?: string;
          };
          required_data_type_keys?: string[];
          aliases?: string[];
          sort_order?: number;
          is_active?: boolean;
          status?: "draft" | "approved" | "archived";
          source_spec_id?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_required_submissions"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_required_submissions_university_id_fkey";
            columns: ["university_id"];
            referencedRelation: "universities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_required_submissions_department_id_fkey";
            columns: ["department_id"];
            referencedRelation: "departments";
            referencedColumns: ["id"];
          }
        ];
      };

      // ---------------------------------------------------------------------
      // 모집요강 (B1/B2)
      // ---------------------------------------------------------------------
      study_admission_specs: {
        Row: {
          id: string;
          university_id: number;
          term: string;
          admission_category: string | null;
          program_type:
            | "language_program"
            | "associate_2yr"
            | "bachelor_3yr_extension"
            | "bachelor_4yr";
          status: "draft" | "reviewing" | "approved" | "archived";
          source_file_url: string | null;
          ai_extraction_log: unknown | null;
          /** JSONB — DepartmentItem[] */
          departments: unknown;
          /** JSONB — RequiredDocument[] */
          required_documents: unknown;
          /** JSONB — Eligibility */
          eligibility: unknown;
          /** JSONB — Schedule */
          schedule: unknown;
          /** JSONB — Tuition */
          tuition: unknown;
          /** JSONB — Scholarship[] */
          scholarships: unknown;
          /** JSONB — Metadata */
          metadata: unknown;
          // 온라인 접수 (양식 작성 대신 가이드+제출서류)
          is_online_submission: boolean;
          online_guide_url: string | null;
          online_form_url: string | null;
          approved_by: string | null;
          approved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          university_id: number;
          term: string;
          admission_category?: string | null;
          is_online_submission?: boolean;
          online_guide_url?: string | null;
          online_form_url?: string | null;
          program_type:
            | "language_program"
            | "associate_2yr"
            | "bachelor_3yr_extension"
            | "bachelor_4yr";
          status?: "draft" | "reviewing" | "approved" | "archived";
          source_file_url?: string | null;
          ai_extraction_log?: unknown | null;
          departments?: unknown;
          required_documents?: unknown;
          eligibility?: unknown;
          schedule?: unknown;
          tuition?: unknown;
          scholarships?: unknown;
          metadata?: unknown;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["study_admission_specs"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "study_admission_specs_university_id_fkey";
            columns: ["university_id"];
            referencedRelation: "universities";
            referencedColumns: ["id"];
          }
        ];
      };
      // 0060 — 서류 항목 구조 (설계: https://claude.ai/artifact/Xqr35jUhQ2JEMHyaSoH17P)
      study_doc_standards: {
        Row: {
          key: string;
          name_ko: string;
          name_vi: string | null;
          is_form_doc: boolean;
          issuing_country: string | null;
          issuer_ko: string | null;
          issuer_vi: string | null;
          validity_days: number | null;
          notarization: string | null;
          original_required: boolean | null;
          issued_within_days: number | null;
          guide_ko: string | null;
          guide_vi: string | null;
          aliases: string[];
          data_type_keys: string[];
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          name_ko: string;
          name_vi?: string | null;
          is_form_doc?: boolean;
          issuing_country?: string | null;
          issuer_ko?: string | null;
          issuer_vi?: string | null;
          validity_days?: number | null;
          notarization?: string | null;
          original_required?: boolean | null;
          issued_within_days?: number | null;
          guide_ko?: string | null;
          guide_vi?: string | null;
          aliases?: string[];
          data_type_keys?: string[];
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["study_doc_standards"]["Insert"]>;
        Relationships: [];
      };
      study_doc_items: {
        Row: {
          key: string;
          name_ko: string;
          name_vi: string | null;
          guide_ko: string | null;
          guide_vi: string | null;
          /** JSONB — DocVariant[] (칸은 모두, 칸 안은 하나만) */
          variants: unknown;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          name_ko: string;
          name_vi?: string | null;
          guide_ko?: string | null;
          guide_vi?: string | null;
          variants?: unknown;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["study_doc_items"]["Insert"]>;
        Relationships: [];
      };
      study_spec_doc_items: {
        Row: {
          id: string;
          spec_id: string;
          spec_department_id: string | null;
          item_key: string;
          required: boolean;
          sort_order: number;
          guide_override_ko: string | null;
          guide_override_vi: string | null;
          /** JSONB — { standards: { [key]: {...} }, allowed_options?: string[] } */
          overrides: unknown;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          spec_id: string;
          spec_department_id?: string | null;
          item_key: string;
          required?: boolean;
          sort_order?: number;
          guide_override_ko?: string | null;
          guide_override_vi?: string | null;
          overrides?: unknown;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["study_spec_doc_items"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "study_spec_doc_items_spec_id_fkey";
            columns: ["spec_id"];
            referencedRelation: "study_admission_specs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_spec_doc_items_item_key_fkey";
            columns: ["item_key"];
            referencedRelation: "study_doc_items";
            referencedColumns: ["key"];
          }
        ];
      };
      study_spec_departments: {
        Row: {
          id: string;
          spec_id: string;
          department_id: number;
          kind: "language" | "regular";
          /** JSONB — 옛 departments JSONB 항목 (faculty·track·years·capacity·korean_min_topik·notes …) */
          info: unknown;
          /** JSONB — Tuition */
          tuition: unknown;
          /** JSONB — Scholarship[] */
          scholarships: unknown;
          /** JSONB — Eligibility. null = 요강 공통 */
          eligibility: unknown | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          spec_id: string;
          department_id: number;
          kind: "language" | "regular";
          info?: unknown;
          tuition?: unknown;
          scholarships?: unknown;
          eligibility?: unknown | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["study_spec_departments"]["Insert"]>;
        Relationships: [];
      };
      study_spec_terms: {
        Row: {
          id: string;
          spec_id: string;
          term: string;
          /** JSONB — Schedule (일반학과) */
          schedule: unknown;
          /** JSONB — Schedule (어학당). 0068 */
          schedule_language: unknown;
          notes: string | null;
          sort_order: number;
          /** 어드민이 학기를 종료한 시각. null = 진행 중. 0081 */
          closed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          spec_id: string;
          term: string;
          schedule?: unknown;
          schedule_language?: unknown;
          closed_at?: string | null;
          notes?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["study_spec_terms"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: {
      // 입학서류 통합 뷰 (B5) — specs + form_files + required_submissions UNION
      study_documents: {
        Row: {
          id: string;
          doc_type: "guideline" | "form" | "submission";
          university_id: number;
          department_label: string | null;
          name: string;
          status: string;
          updated_at: string;
        };
        Relationships: [];
      };
    };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

// =============================================================================
// 도우미 타입 — 어플리케이션 코드에서 사용
// =============================================================================

type PublicTables = Database["public"]["Tables"];

export type Tables<T extends keyof PublicTables> = PublicTables[T]["Row"];
export type TablesInsert<T extends keyof PublicTables> =
  PublicTables[T]["Insert"];
export type TablesUpdate<T extends keyof PublicTables> =
  PublicTables[T]["Update"];

// 자주 쓸 별칭
export type Customer = Tables<"customers">;
export type CustomerStatus = Tables<"customer_statuses">;
export type Consultation = Tables<"customer_consultations">;
export type TrainingCenter = Tables<"training_centers">;
export type TrainingClass = Tables<"training_classes">;
export type CareHome = Tables<"care_homes">;
export type ReservationPayment = Tables<"reservation_payments">;
export type CommissionPayment = Tables<"commission_payments">;
export type EventPayment = Tables<"event_payments">;
export type WelcomePackPayment = Tables<"welcome_pack_payments">;
export type CustomerReminder = Tables<"customer_reminders">;
export type ResumeDraft = Tables<"resume_drafts">;
export type ResumeDraftInsert = TablesInsert<"resume_drafts">;
export type ResumeDraftUpdate = TablesUpdate<"resume_drafts">;
export type SmsMessage = Tables<"sms_messages">;
export type SystemSetting = Tables<"system_settings">;
export type StatusOption = Tables<"status_options">;
export type StudyAdmissionSpec = Tables<"study_admission_specs">;
export type StudyAdmissionSpecInsert = TablesInsert<"study_admission_specs">;
export type StudyAdmissionSpecUpdate = TablesUpdate<"study_admission_specs">;
export type StudyAdmissionFormFile = Tables<"study_admission_form_files">;
export type StudyAdmissionFormFileInsert = TablesInsert<"study_admission_form_files">;
export type StudyAdmissionFormFileUpdate = TablesUpdate<"study_admission_form_files">;
export type StudyStudentDataType = Tables<"study_student_data_types">;
export type StudyStudentDataTypeInsert = TablesInsert<"study_student_data_types">;
export type StudyStudentDataTypeUpdate = TablesUpdate<"study_student_data_types">;

// B3 — 가격·정산
export type StudyPricingPlan = Tables<"study_pricing_plans">;
export type StudyPricingPlanInsert = TablesInsert<"study_pricing_plans">;
export type StudyPricingPlanUpdate = TablesUpdate<"study_pricing_plans">;
export type StudyCenterOrg = Tables<"study_center_orgs">;
export type StudyCenterOrgInsert = TablesInsert<"study_center_orgs">;
export type StudyCenterOrgUpdate = TablesUpdate<"study_center_orgs">;
export type StudyInvoice = Tables<"study_invoices">;
export type StudyInvoiceInsert = TablesInsert<"study_invoices">;
export type StudyInvoiceUpdate = TablesUpdate<"study_invoices">;
export type StudySettlement = Tables<"study_settlements">;
export type StudySettlementInsert = TablesInsert<"study_settlements">;
