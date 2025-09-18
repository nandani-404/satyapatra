import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://zkjsjlsfepnliensyiol.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpranNqbHNmZXBubGllbnN5aW9sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc5NDQ3MjAsImV4cCI6MjA3MzUyMDcyMH0.e5b_0QG4h09afEyOADi01SAWeMbmATDEI3RV2P2yHiI'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testSignup() {
  console.log('Testing Supabase signup...')
  
  const { data, error } = await supabase.auth.signUp({
    email: 'user@gmail.com',
    password: 'TestPassword123!'
  })
  
  if (error) {
    console.error('Signup error:', error)
  } else {
    console.log('Signup success:', data)
  }
}

testSignup()