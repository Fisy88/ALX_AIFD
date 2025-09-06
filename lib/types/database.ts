export interface Database {
  public: {
    Tables: {
      polls: {
        Row: {
          id: string
          question: string
          created_at: string
          updated_at: string
          user_id: string
          is_active: boolean
        }
        Insert: {
          id?: string
          question: string
          created_at?: string
          updated_at?: string
          user_id: string
          is_active?: boolean
        }
        Update: {
          id?: string
          question?: string
          created_at?: string
          updated_at?: string
          user_id?: string
          is_active?: boolean
        }
      }
      poll_options: {
        Row: {
          id: string
          poll_id: string
          text: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          poll_id: string
          text: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          poll_id?: string
          text?: string
          created_at?: string
          updated_at?: string
        }
      }
      votes: {
        Row: {
          id: string
          poll_id: string
          option_id: string
          user_id: string | null
          ip_address: string | null
          created_at: string
        }
        Insert: {
          id?: string
          poll_id: string
          option_id: string
          user_id?: string | null
          ip_address?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          poll_id?: string
          option_id?: string
          user_id?: string | null
          ip_address?: string | null
          created_at?: string
        }
      }
    }
  }
}

export type Poll = Database['public']['Tables']['polls']['Row']
export type PollOption = Database['public']['Tables']['poll_options']['Row']
export type Vote = Database['public']['Tables']['votes']['Row']

export type PollWithOptions = Poll & {
  options: PollOption[]
  vote_counts: { [option_id: string]: number }
}

