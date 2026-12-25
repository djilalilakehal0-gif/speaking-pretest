
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "appointments": {
                  Row: {
                    "barber_id": string,"barber_name": string,"cancel_reason": string | null,"cancelled_at": string | null,"category": Database["public"]['Enums']["service_category"],"child_id": string | null,"child_name": string | null,"created_at": string,"customer_id": string | null,"discount_cents": number,"ends_at": string,"guest_name": string | null,"guest_phone": string | null,"id": string,"note": string | null,"paid_cents": number,"price_cents": number,"promotion_id": string | null,"reference": string,"reminded_at": string | null,"service_id": string,"service_name": string,"starts_at": string,"status": Database["public"]['Enums']["appointment_status"],"total_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"barber_name": string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"category": Database["public"]['Enums']["service_category"],"child_id"?: string | null,"child_name"?: string | null,"created_at"?: string,"customer_id"?: string | null,"discount_cents"?: number,"ends_at": string,"guest_name"?: string | null,"guest_phone"?: string | null,"id"?: string,"note"?: string | null,"paid_cents"?: number,"price_cents": number,"promotion_id"?: string | null,"reference"?: string,"reminded_at"?: string | null,"service_id": string,"service_name": string,"starts_at": string,"status"?: Database["public"]['Enums']["appointment_status"],"total_cents"?: never
                  }
                  Update: {
                    "barber_id"?: string,"barber_name"?: string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"category"?: Database["public"]['Enums']["service_category"],"child_id"?: string | null,"child_name"?: string | null,"created_at"?: string,"customer_id"?: string | null,"discount_cents"?: number,"ends_at"?: string,"guest_name"?: string | null,"guest_phone"?: string | null,"id"?: string,"note"?: string | null,"paid_cents"?: number,"price_cents"?: number,"promotion_id"?: string | null,"reference"?: string,"reminded_at"?: string | null,"service_id"?: string,"service_name"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["appointment_status"],"total_cents"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_child_id_fkey"
      columns: ["child_id"]
isOneToOne: false
      referencedRelation: "children"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_promotion_id_fkey"
      columns: ["promotion_id"]
isOneToOne: false
      referencedRelation: "promotions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"availability_pings": {
                  Row: {
                    "day": string,"touched_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"touched_at"?: string
                  }
                  Update: {
                    "day"?: string,"touched_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"barber_hours": {
                  Row: {
                    "barber_id": string,"ends": string,"id": string,"starts": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"ends": string,"id"?: string,"starts": string,"weekday": number
                  }
                  Update: {
                    "barber_id"?: string,"ends"?: string,"id"?: string,"starts"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "barber_hours_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"barber_services": {
                  Row: {
                    "barber_id": string,"service_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"service_id": string
                  }
                  Update: {
                    "barber_id"?: string,"service_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "barber_services_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "barber_services_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"barber_time_off": {
                  Row: {
                    "barber_id": string,"ends_at": string,"id": string,"reason": string | null,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"ends_at": string,"id"?: string,"reason"?: string | null,"starts_at": string
                  }
                  Update: {
                    "barber_id"?: string,"ends_at"?: string,"id"?: string,"reason"?: string | null,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "barber_time_off_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"barbers": {
                  Row: {
                    "active": boolean,"bio": string,"created_at": string,"id": string,"name": string,"photo_url": string | null,"sort_order": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"bio"?: string,"created_at"?: string,"id"?: string,"name": string,"photo_url"?: string | null,"sort_order"?: number,"title"?: string
                  }
                  Update: {
                    "active"?: boolean,"bio"?: string,"created_at"?: string,"id"?: string,"name"?: string,"photo_url"?: string | null,"sort_order"?: number,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"business_hours": {
                  Row: {
                    "closed": boolean,"closes": string,"opens": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closed"?: boolean,"closes"?: string,"opens"?: string,"weekday": number
                  }
                  Update: {
                    "closed"?: boolean,"closes"?: string,"opens"?: string,"weekday"?: number
                  }
                  Relationships: [
                    
                  ]
                },"children": {
                  Row: {
                    "birth_year": number,"created_at": string,"id": string,"name": string,"notes": string | null,"parent_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_year": number,"created_at"?: string,"id"?: string,"name": string,"notes"?: string | null,"parent_id"?: string
                  }
                  Update: {
                    "birth_year"?: number,"created_at"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"parent_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "children_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"closures": {
                  Row: {
                    "ends_on": string,"id": string,"reason": string | null,"starts_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ends_on": string,"id"?: string,"reason"?: string | null,"starts_on": string
                  }
                  Update: {
                    "ends_on"?: string,"id"?: string,"reason"?: string | null,"starts_on"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "appointment_id": string | null,"body": string,"created_at": string,"id": string,"kind": string,"push_claimed_at": string | null,"read_at": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appointment_id"?: string | null,"body": string,"created_at"?: string,"id"?: string,"kind": string,"push_claimed_at"?: string | null,"read_at"?: string | null,"title": string,"user_id": string
                  }
                  Update: {
                    "appointment_id"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"push_claimed_at"?: string | null,"read_at"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_appointment_id_fkey"
      columns: ["appointment_id"]
isOneToOne: false
      referencedRelation: "appointments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_cents": number,"appointment_id": string,"id": string,"method": Database["public"]['Enums']["payment_method"],"paid_at": string,"recorded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"appointment_id": string,"id"?: string,"method": Database["public"]['Enums']["payment_method"],"paid_at"?: string,"recorded_by"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"appointment_id"?: string,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"paid_at"?: string,"recorded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_appointment_id_fkey"
      columns: ["appointment_id"]
isOneToOne: false
      referencedRelation: "appointments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "barber_id": string | null,"created_at": string,"full_name": string,"id": string,"offers_enabled": boolean,"phone": string | null,"reminders_enabled": boolean,"role": Database["public"]['Enums']["user_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id"?: string | null,"created_at"?: string,"full_name"?: string,"id": string,"offers_enabled"?: boolean,"phone"?: string | null,"reminders_enabled"?: boolean,"role"?: Database["public"]['Enums']["user_role"]
                  }
                  Update: {
                    "barber_id"?: string | null,"created_at"?: string,"full_name"?: string,"id"?: string,"offers_enabled"?: boolean,"phone"?: string | null,"reminders_enabled"?: boolean,"role"?: Database["public"]['Enums']["user_role"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: true
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"promotions": {
                  Row: {
                    "active": boolean,"category": Database["public"]['Enums']["service_category"] | null,"code": string,"created_at": string,"description": string,"ends_on": string | null,"featured": boolean,"id": string,"kind": Database["public"]['Enums']["discount_kind"],"max_uses": number | null,"once_per_customer": boolean,"starts_on": string,"title": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"category"?: Database["public"]['Enums']["service_category"] | null,"code": string,"created_at"?: string,"description"?: string,"ends_on"?: string | null,"featured"?: boolean,"id"?: string,"kind": Database["public"]['Enums']["discount_kind"],"max_uses"?: number | null,"once_per_customer"?: boolean,"starts_on"?: string,"title": string,"value": number
                  }
                  Update: {
                    "active"?: boolean,"category"?: Database["public"]['Enums']["service_category"] | null,"code"?: string,"created_at"?: string,"description"?: string,"ends_on"?: string | null,"featured"?: boolean,"id"?: string,"kind"?: Database["public"]['Enums']["discount_kind"],"max_uses"?: number | null,"once_per_customer"?: boolean,"starts_on"?: string,"title"?: string,"value"?: number
                  }
                  Relationships: [
                    
                  ]
                },"push_tokens": {
                  Row: {
                    "token": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "token": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "token"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"services": {
                  Row: {
                    "active": boolean,"category": Database["public"]['Enums']["service_category"],"created_at": string,"description": string,"duration_minutes": number,"id": string,"name": string,"price_cents": number,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"category": Database["public"]['Enums']["service_category"],"created_at"?: string,"description"?: string,"duration_minutes": number,"id"?: string,"name": string,"price_cents": number,"sort_order"?: number
                  }
                  Update: {
                    "active"?: boolean,"category"?: Database["public"]['Enums']["service_category"],"created_at"?: string,"description"?: string,"duration_minutes"?: number,"id"?: string,"name"?: string,"price_cents"?: number,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"shop_settings": {
                  Row: {
                    "address": string | null,"cancel_window_hours": number,"currency": string,"id": number,"max_active_bookings": number,"max_advance_days": number,"min_notice_minutes": number,"name": string,"phone": string | null,"reminder_hours": number,"slot_minutes": number,"timezone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"cancel_window_hours"?: number,"currency"?: string,"id"?: number,"max_active_bookings"?: number,"max_advance_days"?: number,"min_notice_minutes"?: number,"name"?: string,"phone"?: string | null,"reminder_hours"?: number,"slot_minutes"?: number,"timezone"?: string
                  }
                  Update: {
                    "address"?: string | null,"cancel_window_hours"?: number,"currency"?: string,"id"?: number,"max_active_bookings"?: number,"max_advance_days"?: number,"min_notice_minutes"?: number,"name"?: string,"phone"?: string | null,"reminder_hours"?: number,"slot_minutes"?: number,"timezone"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_customers":
{ Args: { "p_id"?: string,"p_limit"?: number,"p_offset"?: number,"p_search"?: string }; Returns: {
              "barber_id": string,"created_at": string,"email": string,"full_name": string,"id": string,"last_visit": string,"no_shows": number,"phone": string,"role": Database["public"]['Enums']["user_role"],"spent_cents": number,"upcoming": number,"visits": number
            }[]
                           },
"admin_dashboard":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_report":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"announce_promotion":
{ Args: { "p_promotion": string }; Returns: number
                           },
"available_days":
{ Args: { "p_appointment"?: string,"p_barber"?: string,"p_days": number,"p_from": string,"p_service": string,"p_staff"?: boolean }; Returns: {
              "day": string,"open_slots": number
            }[]
                           },
"available_slots":
{ Args: { "p_appointment"?: string,"p_barber"?: string,"p_day": string,"p_service": string,"p_staff"?: boolean }; Returns: {
              "barber_id": string,"starts_at": string
            }[]
                           },
"book_appointment":
{ Args: { "p_barber"?: string,"p_child"?: string,"p_note"?: string,"p_promo"?: string,"p_service": string,"p_starts_at": string }; Returns: {
              "barber_id": string,
"barber_name": string,
"cancel_reason": string | null,
"cancelled_at": string | null,
"category": Database["public"]['Enums']["service_category"],
"child_id": string | null,
"child_name": string | null,
"created_at": string,
"customer_id": string | null,
"discount_cents": number,
"ends_at": string,
"guest_name": string | null,
"guest_phone": string | null,
"id": string,
"note": string | null,
"paid_cents": number,
"price_cents": number,
"promotion_id": string | null,
"reference": string,
"reminded_at": string | null,
"service_id": string,
"service_name": string,
"starts_at": string,
"status": Database["public"]['Enums']["appointment_status"],
"total_cents": number
            }
                          SetofOptions: {
        from: "*"
        to: "appointments"
        isOneToOne: true
        isSetofReturn: false
      } },
"cancel_appointment":
{ Args: { "p_appointment": string,"p_reason"?: string }; Returns: {
              "barber_id": string,
"barber_name": string,
"cancel_reason": string | null,
"cancelled_at": string | null,
"category": Database["public"]['Enums']["service_category"],
"child_id": string | null,
"child_name": string | null,
"created_at": string,
"customer_id": string | null,
"discount_cents": number,
"ends_at": string,
"guest_name": string | null,
"guest_phone": string | null,
"id": string,
"note": string | null,
"paid_cents": number,
"price_cents": number,
"promotion_id": string | null,
"reference": string,
"reminded_at": string | null,
"service_id": string,
"service_name": string,
"starts_at": string,
"status": Database["public"]['Enums']["appointment_status"],
"total_cents": number
            }
                          SetofOptions: {
        from: "*"
        to: "appointments"
        isOneToOne: true
        isSetofReturn: false
      } },
"claim_push_batch":
{ Args: { "p_limit"?: number }; Returns: {
              "appointment_id": string,"body": string,"notification_id": string,"title": string,"tokens": (string)[]
            }[]
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"drop_push_tokens":
{ Args: { "p_tokens": (string)[] }; Returns: undefined
                           },
"quote_promotion":
{ Args: { "p_code": string,"p_service": string }; Returns: {
              "discount_cents": number,"title": string
            }[]
                           },
"record_payment":
{ Args: { "p_amount_cents": number,"p_appointment": string,"p_method": Database["public"]['Enums']["payment_method"] }; Returns: {
              "barber_id": string,
"barber_name": string,
"cancel_reason": string | null,
"cancelled_at": string | null,
"category": Database["public"]['Enums']["service_category"],
"child_id": string | null,
"child_name": string | null,
"created_at": string,
"customer_id": string | null,
"discount_cents": number,
"ends_at": string,
"guest_name": string | null,
"guest_phone": string | null,
"id": string,
"note": string | null,
"paid_cents": number,
"price_cents": number,
"promotion_id": string | null,
"reference": string,
"reminded_at": string | null,
"service_id": string,
"service_name": string,
"starts_at": string,
"status": Database["public"]['Enums']["appointment_status"],
"total_cents": number
            }
                          SetofOptions: {
        from: "*"
        to: "appointments"
        isOneToOne: true
        isSetofReturn: false
      } },
"remove_push_token":
{ Args: { "p_token": string }; Returns: undefined
                           },
"reschedule_appointment":
{ Args: { "p_appointment": string,"p_barber"?: string,"p_starts_at": string }; Returns: {
              "barber_id": string,
"barber_name": string,
"cancel_reason": string | null,
"cancelled_at": string | null,
"category": Database["public"]['Enums']["service_category"],
"child_id": string | null,
"child_name": string | null,
"created_at": string,
"customer_id": string | null,
"discount_cents": number,
"ends_at": string,
"guest_name": string | null,
"guest_phone": string | null,
"id": string,
"note": string | null,
"paid_cents": number,
"price_cents": number,
"promotion_id": string | null,
"reference": string,
"reminded_at": string | null,
"service_id": string,
"service_name": string,
"starts_at": string,
"status": Database["public"]['Enums']["appointment_status"],
"total_cents": number
            }
                          SetofOptions: {
        from: "*"
        to: "appointments"
        isOneToOne: true
        isSetofReturn: false
      } },
"save_barber":
{ Args: { "p_active": boolean,"p_bio": string,"p_hours": Json,"p_id": string,"p_name": string,"p_photo_url": string,"p_service_ids": (string)[],"p_title": string }; Returns: string
                           },
"save_push_token":
{ Args: { "p_token": string }; Returns: undefined
                           },
"set_appointment_status":
{ Args: { "p_appointment": string,"p_status": Database["public"]['Enums']["appointment_status"] }; Returns: {
              "barber_id": string,
"barber_name": string,
"cancel_reason": string | null,
"cancelled_at": string | null,
"category": Database["public"]['Enums']["service_category"],
"child_id": string | null,
"child_name": string | null,
"created_at": string,
"customer_id": string | null,
"discount_cents": number,
"ends_at": string,
"guest_name": string | null,
"guest_phone": string | null,
"id": string,
"note": string | null,
"paid_cents": number,
"price_cents": number,
"promotion_id": string | null,
"reference": string,
"reminded_at": string | null,
"service_id": string,
"service_name": string,
"starts_at": string,
"status": Database["public"]['Enums']["appointment_status"],
"total_cents": number
            }
                          SetofOptions: {
        from: "*"
        to: "appointments"
        isOneToOne: true
        isSetofReturn: false
      } },
"set_user_role":
{ Args: { "p_barber"?: string,"p_role": Database["public"]['Enums']["user_role"],"p_user": string }; Returns: undefined
                           },
"staff_book":
{ Args: { "p_barber": string,"p_customer"?: string,"p_guest_name": string,"p_guest_phone"?: string,"p_note"?: string,"p_service": string,"p_starts_at": string }; Returns: {
              "barber_id": string,
"barber_name": string,
"cancel_reason": string | null,
"cancelled_at": string | null,
"category": Database["public"]['Enums']["service_category"],
"child_id": string | null,
"child_name": string | null,
"created_at": string,
"customer_id": string | null,
"discount_cents": number,
"ends_at": string,
"guest_name": string | null,
"guest_phone": string | null,
"id": string,
"note": string | null,
"paid_cents": number,
"price_cents": number,
"promotion_id": string | null,
"reference": string,
"reminded_at": string | null,
"service_id": string,
"service_name": string,
"starts_at": string,
"status": Database["public"]['Enums']["appointment_status"],
"total_cents": number
            }
                          SetofOptions: {
        from: "*"
        to: "appointments"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "appointment_status": "confirmed"|"completed"|"cancelled"|"no_show","discount_kind": "percent"|"fixed","payment_method": "cash"|"card"|"transfer","service_category": "men"|"children","user_role": "customer"|"barber"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "appointment_status": ["confirmed", "completed", "cancelled", "no_show"],"discount_kind": ["percent", "fixed"],"payment_method": ["cash", "card", "transfer"],"service_category": ["men", "children"],"user_role": ["customer", "barber", "admin"]
          }
        }
} as const
