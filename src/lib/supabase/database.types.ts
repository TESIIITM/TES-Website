
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "admin_users": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"announcements": {
                  Row: {
                    "created_at": string,"details": string | null,"id": string,"is_published": boolean,"label": string,"primary_label": string | null,"primary_url": string | null,"published_on": string,"secondary_label": string | null,"secondary_url": string | null,"summary": string,"title": string,"title_emphasis": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"is_published"?: boolean,"label"?: string,"primary_label"?: string | null,"primary_url"?: string | null,"published_on"?: string,"secondary_label"?: string | null,"secondary_url"?: string | null,"summary": string,"title": string,"title_emphasis"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"is_published"?: boolean,"label"?: string,"primary_label"?: string | null,"primary_url"?: string | null,"published_on"?: string,"secondary_label"?: string | null,"secondary_url"?: string | null,"summary"?: string,"title"?: string,"title_emphasis"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"application_views": {
                  Row: {
                    "application_id": string,"user_id": string,"viewed_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "application_id": string,"user_id": string,"viewed_at"?: string
                  }
                  Update: {
                    "application_id"?: string,"user_id"?: string,"viewed_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "application_views_application_id_fkey"
      columns: ["application_id"]
isOneToOne: false
      referencedRelation: "applications"
      referencedColumns: ["id"]
    }
                  ]
                },"applications": {
                  Row: {
                    "additional_info": string | null,"admin_notes": string | null,"admin_scores": NonNullable<Json>,"ai_error": string | null,"ai_evaluated_at": string | null,"ai_evaluation": Json | null,"ai_model": string | null,"ai_status": string,"auto_evidence": NonNullable<Json>,"auto_scores": NonNullable<Json>,"commitment": Database["public"]['Enums']["commitment_preference"],"contributions": string,"created_at": string,"department": string | null,"domains": (string)[],"email": string,"email_error": string | null,"email_sent_at": string | null,"email_status": string,"id": string,"knowledge": string,"links": (string)[],"name": string,"other_clubs": boolean | null,"other_clubs_detail": string | null,"plan": string,"resume_path": string | null,"role": string | null,"roles": (string)[],"roll_number": string,"showcase": string,"status": Database["public"]['Enums']["application_status"],"updated_at": string,"weekly_hours": number,"year_of_study": string
                  }
                  ComputedFields: never
                  Insert: {
                    "additional_info"?: string | null,"admin_notes"?: string | null,"admin_scores"?: NonNullable<Json>,"ai_error"?: string | null,"ai_evaluated_at"?: string | null,"ai_evaluation"?: Json | null,"ai_model"?: string | null,"ai_status"?: string,"auto_evidence"?: NonNullable<Json>,"auto_scores"?: NonNullable<Json>,"commitment": Database["public"]['Enums']["commitment_preference"],"contributions": string,"created_at"?: string,"department"?: string | null,"domains"?: (string)[],"email": string,"email_error"?: string | null,"email_sent_at"?: string | null,"email_status"?: string,"id"?: string,"knowledge": string,"links"?: (string)[],"name": string,"other_clubs"?: boolean | null,"other_clubs_detail"?: string | null,"plan": string,"resume_path"?: string | null,"role"?: string | null,"roles"?: (string)[],"roll_number": string,"showcase": string,"status"?: Database["public"]['Enums']["application_status"],"updated_at"?: string,"weekly_hours": number,"year_of_study": string
                  }
                  Update: {
                    "additional_info"?: string | null,"admin_notes"?: string | null,"admin_scores"?: NonNullable<Json>,"ai_error"?: string | null,"ai_evaluated_at"?: string | null,"ai_evaluation"?: Json | null,"ai_model"?: string | null,"ai_status"?: string,"auto_evidence"?: NonNullable<Json>,"auto_scores"?: NonNullable<Json>,"commitment"?: Database["public"]['Enums']["commitment_preference"],"contributions"?: string,"created_at"?: string,"department"?: string | null,"domains"?: (string)[],"email"?: string,"email_error"?: string | null,"email_sent_at"?: string | null,"email_status"?: string,"id"?: string,"knowledge"?: string,"links"?: (string)[],"name"?: string,"other_clubs"?: boolean | null,"other_clubs_detail"?: string | null,"plan"?: string,"resume_path"?: string | null,"role"?: string | null,"roles"?: (string)[],"roll_number"?: string,"showcase"?: string,"status"?: Database["public"]['Enums']["application_status"],"updated_at"?: string,"weekly_hours"?: number,"year_of_study"?: string
                  }
                  Relationships: [
                    
                  ]
                },"content_log": {
                  Row: {
                    "action": string,"actor_email": string | null,"actor_id": string | null,"actor_name": string | null,"actor_role": string,"created_at": string,"deleted_row": Json | null,"id": number,"item_id": string | null,"item_title": string | null,"section": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_email"?: string | null,"actor_id"?: string | null,"actor_name"?: string | null,"actor_role": string,"created_at"?: string,"deleted_row"?: Json | null,"id"?: never,"item_id"?: string | null,"item_title"?: string | null,"section": string
                  }
                  Update: {
                    "action"?: string,"actor_email"?: string | null,"actor_id"?: string | null,"actor_name"?: string | null,"actor_role"?: string,"created_at"?: string,"deleted_row"?: Json | null,"id"?: never,"item_id"?: string | null,"item_title"?: string | null,"section"?: string
                  }
                  Relationships: [
                    
                  ]
                },"domains": {
                  Row: {
                    "created_at": string,"detail": string,"id": string,"sort_order": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"detail": string,"id"?: string,"sort_order"?: number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"detail"?: string,"id"?: string,"sort_order"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"events": {
                  Row: {
                    "created_at": string,"ends_on": string | null,"id": string,"is_published": boolean,"link_label": string | null,"link_url": string | null,"starts_on": string,"summary": string,"time_label": string | null,"title": string,"updated_at": string,"venue": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ends_on"?: string | null,"id"?: string,"is_published"?: boolean,"link_label"?: string | null,"link_url"?: string | null,"starts_on": string,"summary": string,"time_label"?: string | null,"title": string,"updated_at"?: string,"venue"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"ends_on"?: string | null,"id"?: string,"is_published"?: boolean,"link_label"?: string | null,"link_url"?: string | null,"starts_on"?: string,"summary"?: string,"time_label"?: string | null,"title"?: string,"updated_at"?: string,"venue"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"github_repos": {
                  Row: {
                    "created_at": string,"description": string | null,"full_name": string,"headline": string | null,"headline_emphasis": string | null,"id": string,"is_featured": boolean,"is_published": boolean,"sort_order": number,"title": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"full_name": string,"headline"?: string | null,"headline_emphasis"?: string | null,"id"?: string,"is_featured"?: boolean,"is_published"?: boolean,"sort_order"?: number,"title"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"full_name"?: string,"headline"?: string | null,"headline_emphasis"?: string | null,"id"?: string,"is_featured"?: boolean,"is_published"?: boolean,"sort_order"?: number,"title"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"github_settings": {
                  Row: {
                    "contributors_heading": string,"contributors_intro": string | null,"hidden_logins": (string)[],"id": boolean,"max_contributors": number,"show_contributors": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contributors_heading"?: string,"contributors_intro"?: string | null,"hidden_logins"?: (string)[],"id"?: boolean,"max_contributors"?: number,"show_contributors"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "contributors_heading"?: string,"contributors_intro"?: string | null,"hidden_logins"?: (string)[],"id"?: boolean,"max_contributors"?: number,"show_contributors"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"hackathon_members": {
                  Row: {
                    "created_at": string,"email": string,"github": string | null,"id": string,"name": string,"phone": string | null,"position": number,"roll_number": string,"team_id": string,"year_of_study": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"github"?: string | null,"id"?: string,"name": string,"phone"?: string | null,"position": number,"roll_number": string,"team_id": string,"year_of_study": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"github"?: string | null,"id"?: string,"name"?: string,"phone"?: string | null,"position"?: number,"roll_number"?: string,"team_id"?: string,"year_of_study"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hackathon_members_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "hackathon_teams"
      referencedColumns: ["id"]
    }
                  ]
                },"hackathon_question_messages": {
                  Row: {
                    "admin_email": string | null,"author": string,"body": string,"created_at": string,"email_error": string | null,"email_status": string | null,"id": string,"question_id": string,"replier_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_email"?: string | null,"author": string,"body": string,"created_at"?: string,"email_error"?: string | null,"email_status"?: string | null,"id"?: string,"question_id": string,"replier_name"?: string | null
                  }
                  Update: {
                    "admin_email"?: string | null,"author"?: string,"body"?: string,"created_at"?: string,"email_error"?: string | null,"email_status"?: string | null,"id"?: string,"question_id"?: string,"replier_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "hackathon_question_messages_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "hackathon_questions"
      referencedColumns: ["id"]
    }
                  ]
                },"hackathon_questions": {
                  Row: {
                    "access_token": string,"created_at": string,"email": string,"id": string,"last_message_at": string,"name": string,"status": string,"subject": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_token": string,"created_at"?: string,"email": string,"id"?: string,"last_message_at"?: string,"name": string,"status"?: string,"subject": string,"updated_at"?: string
                  }
                  Update: {
                    "access_token"?: string,"created_at"?: string,"email"?: string,"id"?: string,"last_message_at"?: string,"name"?: string,"status"?: string,"subject"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"hackathon_settings": {
                  Row: {
                    "about": string,"community_url": string | null,"ends_on": string | null,"finale_on": string | null,"finale_venue": string,"id": boolean,"is_open": boolean,"is_public": boolean,"judging": string,"max_team_size": number,"min_team_size": number,"popup_body": string,"popup_button_href": string,"popup_button_label": string,"popup_title": string,"popup_visible": boolean,"prizes": string,"registration_closes_at": string | null,"registration_opens_at": string | null,"rules": string,"schedule": string,"shortlist_on": string | null,"site_button_detail": string,"site_button_label": string,"site_button_visible": boolean,"starts_on": string | null,"submission_due_at": string | null,"tagline": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "about"?: string,"community_url"?: string | null,"ends_on"?: string | null,"finale_on"?: string | null,"finale_venue"?: string,"id"?: boolean,"is_open"?: boolean,"is_public"?: boolean,"judging"?: string,"max_team_size"?: number,"min_team_size"?: number,"popup_body"?: string,"popup_button_href"?: string,"popup_button_label"?: string,"popup_title"?: string,"popup_visible"?: boolean,"prizes"?: string,"registration_closes_at"?: string | null,"registration_opens_at"?: string | null,"rules"?: string,"schedule"?: string,"shortlist_on"?: string | null,"site_button_detail"?: string,"site_button_label"?: string,"site_button_visible"?: boolean,"starts_on"?: string | null,"submission_due_at"?: string | null,"tagline"?: string,"title"?: string,"updated_at"?: string
                  }
                  Update: {
                    "about"?: string,"community_url"?: string | null,"ends_on"?: string | null,"finale_on"?: string | null,"finale_venue"?: string,"id"?: boolean,"is_open"?: boolean,"is_public"?: boolean,"judging"?: string,"max_team_size"?: number,"min_team_size"?: number,"popup_body"?: string,"popup_button_href"?: string,"popup_button_label"?: string,"popup_title"?: string,"popup_visible"?: boolean,"prizes"?: string,"registration_closes_at"?: string | null,"registration_opens_at"?: string | null,"rules"?: string,"schedule"?: string,"shortlist_on"?: string | null,"site_button_detail"?: string,"site_button_label"?: string,"site_button_visible"?: boolean,"starts_on"?: string | null,"submission_due_at"?: string | null,"tagline"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"hackathon_teams": {
                  Row: {
                    "admin_notes": string | null,"community_joined_at": string | null,"created_at": string,"edit_token": string,"email_error": string | null,"email_status": string | null,"id": string,"idea": string | null,"idea_slides_name": string | null,"idea_slides_path": string | null,"name": string,"problem": string,"problem_title": string | null,"showcase_agreed_at": string | null,"wants_mentor": boolean | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_notes"?: string | null,"community_joined_at"?: string | null,"created_at"?: string,"edit_token": string,"email_error"?: string | null,"email_status"?: string | null,"id"?: string,"idea"?: string | null,"idea_slides_name"?: string | null,"idea_slides_path"?: string | null,"name": string,"problem": string,"problem_title"?: string | null,"showcase_agreed_at"?: string | null,"wants_mentor"?: boolean | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "admin_notes"?: string | null,"community_joined_at"?: string | null,"created_at"?: string,"edit_token"?: string,"email_error"?: string | null,"email_status"?: string | null,"id"?: string,"idea"?: string | null,"idea_slides_name"?: string | null,"idea_slides_path"?: string | null,"name"?: string,"problem"?: string,"problem_title"?: string | null,"showcase_agreed_at"?: string | null,"wants_mentor"?: boolean | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"instagram_posts": {
                  Row: {
                    "caption": string | null,"created_at": string,"id": string,"image_url": string | null,"is_published": boolean,"posted_on": string,"updated_at": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string | null,"created_at"?: string,"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"posted_on": string,"updated_at"?: string,"url": string
                  }
                  Update: {
                    "caption"?: string | null,"created_at"?: string,"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"posted_on"?: string,"updated_at"?: string,"url"?: string
                  }
                  Relationships: [
                    
                  ]
                },"members": {
                  Row: {
                    "created_at": string,"id": string,"is_published": boolean,"linkedin_url": string | null,"member_group": Database["public"]['Enums']["member_group"],"name": string,"portrait_url": string | null,"role": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_published"?: boolean,"linkedin_url"?: string | null,"member_group": Database["public"]['Enums']["member_group"],"name": string,"portrait_url"?: string | null,"role": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_published"?: boolean,"linkedin_url"?: string | null,"member_group"?: Database["public"]['Enums']["member_group"],"name"?: string,"portrait_url"?: string | null,"role"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recruitment_criteria": {
                  Row: {
                    "guidance": string,"key": string,"label": string,"sort_order": number,"updated_at": string,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "guidance": string,"key": string,"label": string,"sort_order"?: number,"updated_at"?: string,"weight": number
                  }
                  Update: {
                    "guidance"?: string,"key"?: string,"label"?: string,"sort_order"?: number,"updated_at"?: string,"weight"?: number
                  }
                  Relationships: [
                    
                  ]
                },"recruitment_settings": {
                  Row: {
                    "departments": (string)[],"id": boolean,"is_open": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "departments"?: (string)[],"id"?: boolean,"is_open"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "departments"?: (string)[],"id"?: boolean,"is_open"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reviewers": {
                  Row: {
                    "created_at": string,"email": string,"name": string,"team": Database["public"]['Enums']["reviewer_team"],"teams": (Database["public"]['Enums']["reviewer_team"])[],"user_id": string,"year_of_study": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"name": string,"team": Database["public"]['Enums']["reviewer_team"],"teams": (Database["public"]['Enums']["reviewer_team"])[],"user_id": string,"year_of_study": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"name"?: string,"team"?: Database["public"]['Enums']["reviewer_team"],"teams"?: (Database["public"]['Enums']["reviewer_team"])[],"user_id"?: string,"year_of_study"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_settings": {
                  Row: {
                    "contact_email": string,"contribution_guide_url": string,"github_url": string,"hidden_medium_posts": (string)[],"id": boolean,"instagram_url": string,"linkedin_url": string,"medium_url": string,"repository_url": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email": string,"contribution_guide_url": string,"github_url": string,"hidden_medium_posts"?: (string)[],"id"?: boolean,"instagram_url": string,"linkedin_url": string,"medium_url": string,"repository_url": string,"updated_at"?: string
                  }
                  Update: {
                    "contact_email"?: string,"contribution_guide_url"?: string,"github_url"?: string,"hidden_medium_posts"?: (string)[],"id"?: boolean,"instagram_url"?: string,"linkedin_url"?: string,"medium_url"?: string,"repository_url"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stories": {
                  Row: {
                    "category": string,"created_at": string,"id": string,"is_published": boolean,"published_on": string,"slug": string,"summary": string,"title": string,"updated_at": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"published_on": string,"slug": string,"summary": string,"title": string,"updated_at"?: string,"url": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"published_on"?: string,"slug"?: string,"summary"?: string,"title"?: string,"updated_at"?: string,"url"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tech_news": {
                  Row: {
                    "created_at": string,"id": string,"image_url": string | null,"is_published": boolean,"sort_order": number,"source": string | null,"summary": string | null,"title": string,"updated_at": string,"url": string,"week_of": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"sort_order"?: number,"source"?: string | null,"summary"?: string | null,"title": string,"updated_at"?: string,"url": string,"week_of": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"sort_order"?: number,"source"?: string | null,"summary"?: string | null,"title"?: string,"updated_at"?: string,"url"?: string,"week_of"?: string
                  }
                  Relationships: [
                    
                  ]
                },"youtube_videos": {
                  Row: {
                    "channel": string | null,"created_at": string,"id": string,"is_published": boolean,"published_on": string,"thumbnail_url": string | null,"title": string,"updated_at": string,"video_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel"?: string | null,"created_at"?: string,"id"?: string,"is_published"?: boolean,"published_on"?: string,"thumbnail_url"?: string | null,"title": string,"updated_at"?: string,"video_id": string
                  }
                  Update: {
                    "channel"?: string | null,"created_at"?: string,"id"?: string,"is_published"?: boolean,"published_on"?: string,"thumbnail_url"?: string | null,"title"?: string,"updated_at"?: string,"video_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "ask_hackathon_question":
{ Args: { "body": string,"question": Json }; Returns: string
                           },
"can_review_application":
{ Args: { "applicant_roles": (string)[],"applicant_year": string }; Returns: boolean
                           },
"can_review_resume":
{ Args: { "path": string }; Returns: boolean
                           },
"content_image_in_use":
{ Args: { "bucket": string,"object_name": string }; Returns: boolean
                           },
"follow_up_hackathon_question":
{ Args: { "body": string,"token": string }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_content_editor":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_reviewer":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"register_hackathon_team":
{ Args: { "members": Json,"team": Json }; Returns: string
                           },
"set_medium_post_hidden":
{ Args: { "hidden": boolean,"post_id": string }; Returns: undefined
                           },
"staff_display_name":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"staff_role":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"unopened_application_count":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"update_hackathon_team":
{ Args: { "members": Json,"team": Json,"token": string }; Returns: string
                           },
"year_rank":
{ Args: { "year": string }; Returns: number
                           }
          }
          Enums: {
            "application_status": "pending"|"shortlisted"|"selected"|"rejected","commitment_preference": "long_term"|"short_term"|"mixed","member_group": "faculty"|"student","reviewer_team": "operations"|"technical"|"design"|"promotions"|"mentor"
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
  "public": {
          Enums: {
            "application_status": ["pending", "shortlisted", "selected", "rejected"],"commitment_preference": ["long_term", "short_term", "mixed"],"member_group": ["faculty", "student"],"reviewer_team": ["operations", "technical", "design", "promotions", "mentor"]
          }
        }
} as const
