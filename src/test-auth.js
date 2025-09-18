import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://zkjsjlsfepnliensyiol.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpranNqbHNmZXBubGllbnN5aW9sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc5NDQ3MjAsImV4cCI6MjA3MzUyMDcyMH0.e5b_0QG4h09afEyOADi01SAWeMbmATDEI3RV2P2yHiI'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testAuth() {
  console.log('Testing Supabase Auth configuration...')
  
  // Test 1: Check if we can get session
  const { data: session, error: sessionError } = await supabase.auth.getSession()
  console.log('Current session:', session, sessionError)
  
  // Test 2: Try to sign up with a simple email
  console.log('\nTesting signup...')
  const { data: signupData, error: signupError } = await supabase.auth.signUp({
    email: 'test123@test.com',
    password: 'password123'
  })
  
  if (signupError) {
    console.error('Signup error:', signupError)
  } else {
    console.log('Signup success:', signupData)
  }
  
  // Test 3: Try to sign in (this will fail if no user exists)
  console.log('\nTesting signin...')
  const { data: signinData, error: signinError } = await supabase.auth.signInWithPassword({
    email: 'test123@test.com',
    password: 'password123'
  })
  
  if (signinError) {
    console.error('Signin error:', signinError)
  } else {
    console.log('Signin success:', signinData)
  }
}

testAuth()