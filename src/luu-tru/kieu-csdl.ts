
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
            "bai_hoc": {
                  Row: {
                    "cap_nhat": string,"ma": string,"mien_phi": boolean,"noi_dung": NonNullable<Json>,"phien_ban": number,"trang_thai": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cap_nhat"?: string,"ma": string,"mien_phi"?: boolean,"noi_dung": NonNullable<Json>,"phien_ban": number,"trang_thai"?: string
                  }
                  Update: {
                    "cap_nhat"?: string,"ma"?: string,"mien_phi"?: boolean,"noi_dung"?: NonNullable<Json>,"phien_ban"?: number,"trang_thai"?: string
                  }
                  Relationships: [
                    
                  ]
                },"be": {
                  Row: {
                    "am_thanh": boolean,"biet_danh": string,"cap_nhat": string,"con_vat": string,"gia_dinh_id": string,"id": string,"lop": number,"phut_moi_ngay": number | null,"tao_luc": string
                  }
                  ComputedFields: never
                  Insert: {
                    "am_thanh"?: boolean,"biet_danh": string,"cap_nhat"?: string,"con_vat": string,"gia_dinh_id"?: string,"id": string,"lop": number,"phut_moi_ngay"?: number | null,"tao_luc"?: string
                  }
                  Update: {
                    "am_thanh"?: boolean,"biet_danh"?: string,"cap_nhat"?: string,"con_vat"?: string,"gia_dinh_id"?: string,"id"?: string,"lop"?: number,"phut_moi_ngay"?: number | null,"tao_luc"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "be_gia_dinh_id_fkey"
      columns: ["gia_dinh_id"]
isOneToOne: false
      referencedRelation: "gia_dinh"
      referencedColumns: ["id"]
    }
                  ]
                },"cau_hoi": {
                  Row: {
                    "cap_nhat": string,"ma": string,"ma_bai": string,"mien_phi": boolean,"noi_dung": NonNullable<Json>,"phien_ban": number,"trang_thai": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cap_nhat"?: string,"ma": string,"ma_bai": string,"mien_phi"?: boolean,"noi_dung": NonNullable<Json>,"phien_ban": number,"trang_thai"?: string
                  }
                  Update: {
                    "cap_nhat"?: string,"ma"?: string,"ma_bai"?: string,"mien_phi"?: boolean,"noi_dung"?: NonNullable<Json>,"phien_ban"?: number,"trang_thai"?: string
                  }
                  Relationships: [
                    
                  ]
                },"dong_y": {
                  Row: {
                    "dong_y": boolean,"gia_dinh_id": string,"id": number,"luc": string,"phien_ban": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dong_y": boolean,"gia_dinh_id"?: string,"id"?: never,"luc"?: string,"phien_ban": string
                  }
                  Update: {
                    "dong_y"?: boolean,"gia_dinh_id"?: string,"id"?: never,"luc"?: string,"phien_ban"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dong_y_gia_dinh_id_fkey"
      columns: ["gia_dinh_id"]
isOneToOne: false
      referencedRelation: "gia_dinh"
      referencedColumns: ["id"]
    }
                  ]
                },"gia_dinh": {
                  Row: {
                    "chu_id": string,"id": string,"tao_luc": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chu_id": string,"id"?: string,"tao_luc"?: string
                  }
                  Update: {
                    "chu_id"?: string,"id"?: string,"tao_luc"?: string
                  }
                  Relationships: [
                    
                  ]
                },"gioi_han": {
                  Row: {
                    "cua_so": string,"khoa": string,"so_lan": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cua_so"?: string,"khoa": string,"so_lan"?: number,"user_id": string
                  }
                  Update: {
                    "cua_so"?: string,"khoa"?: string,"so_lan"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"khu_vuon": {
                  Row: {
                    "be_id": string,"id": string,"loai": string,"luc": string,"ly_do": string,"so": number
                  }
                  ComputedFields: never
                  Insert: {
                    "be_id": string,"id"?: string,"loai": string,"luc"?: string,"ly_do": string,"so": number
                  }
                  Update: {
                    "be_id"?: string,"id"?: string,"loai"?: string,"luc"?: string,"ly_do"?: string,"so"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "khu_vuon_be_id_fkey"
      columns: ["be_id"]
isOneToOne: false
      referencedRelation: "be"
      referencedColumns: ["id"]
    }
                  ]
                },"luot_hoc": {
                  Row: {
                    "bat_dau": string,"be_id": string,"id": string,"ket_thuc": string,"ma_bai": string,"seq": number,"so_cau": number,"so_dung": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bat_dau": string,"be_id": string,"id": string,"ket_thuc": string,"ma_bai": string,"seq"?: number,"so_cau": number,"so_dung": number
                  }
                  Update: {
                    "bat_dau"?: string,"be_id"?: string,"id"?: string,"ket_thuc"?: string,"ma_bai"?: string,"seq"?: number,"so_cau"?: number,"so_dung"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "luot_hoc_be_id_fkey"
      columns: ["be_id"]
isOneToOne: false
      referencedRelation: "be"
      referencedColumns: ["id"]
    }
                  ]
                },"tien_do": {
                  Row: {
                    "be_id": string,"cap_nhat": string,"ma_bai": string,"on_lai": string | null,"trang_thai": string
                  }
                  ComputedFields: never
                  Insert: {
                    "be_id": string,"cap_nhat"?: string,"ma_bai": string,"on_lai"?: string | null,"trang_thai": string
                  }
                  Update: {
                    "be_id"?: string,"cap_nhat"?: string,"ma_bai"?: string,"on_lai"?: string | null,"trang_thai"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tien_do_be_id_fkey"
      columns: ["be_id"]
isOneToOne: false
      referencedRelation: "be"
      referencedColumns: ["id"]
    }
                  ]
                },"tien_do_may": {
                  Row: {
                    "be_id": string,"cap_nhat": string,"du_lieu": NonNullable<Json>,"may_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "be_id": string,"cap_nhat"?: string,"du_lieu": NonNullable<Json>,"may_id": string
                  }
                  Update: {
                    "be_id"?: string,"cap_nhat"?: string,"du_lieu"?: NonNullable<Json>,"may_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tien_do_may_be_id_fkey"
      columns: ["be_id"]
isOneToOne: false
      referencedRelation: "be"
      referencedColumns: ["id"]
    }
                  ]
                },"tra_loi": {
                  Row: {
                    "be_id": string,"dap_an_be": string,"dung": boolean,"giay": number,"hat_giong": number,"id": string,"lan_thu": number,"luc": string,"luot_id": string,"ma_bai": string,"mau": string,"muc_do": number,"ngay": string,"seq": number,"tuong_tu": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "be_id": string,"dap_an_be": string,"dung": boolean,"giay": number,"hat_giong": number,"id": string,"lan_thu": number,"luc": string,"luot_id": string,"ma_bai": string,"mau": string,"muc_do": number,"ngay": string,"seq"?: number,"tuong_tu"?: boolean
                  }
                  Update: {
                    "be_id"?: string,"dap_an_be"?: string,"dung"?: boolean,"giay"?: number,"hat_giong"?: number,"id"?: string,"lan_thu"?: number,"luc"?: string,"luot_id"?: string,"ma_bai"?: string,"mau"?: string,"muc_do"?: number,"ngay"?: string,"seq"?: number,"tuong_tu"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "tra_loi_be_id_fkey"
      columns: ["be_id"]
isOneToOne: false
      referencedRelation: "be"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "ap_gioi_han":
{ Args: { "p_khoa": string }; Returns: boolean
                           },
"bao_cao_be":
{ Args: { "goi": Json }; Returns: Json
                           },
"da_dong_y":
{ Args: { "p_gia_dinh": string }; Returns: boolean
                           },
"dong_bo_hoc_tap":
{ Args: { "goi": Json }; Returns: Json
                           },
"gia_dinh_cua_toi":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"gio_iso":
{ Args: { "p": string }; Returns: string
                           },
"lay_thay_doi":
{ Args: { "goi": Json }; Returns: Json
                           },
"loi_api":
{ Args: { "p_ma": string,"p_thong_bao": string,"p_thu_lai"?: boolean }; Returns: Json
                           },
"tinh_lai_tien_do":
{ Args: { "p_be": string,"p_ma_bai"?: (string)[] }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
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
            
          }
        }
} as const
