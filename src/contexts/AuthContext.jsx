import { createContext, useContext, useEffect, useState } from 'react'
import { authService } from '../services/authService'

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = authService.onAuthStateChange(async (firebaseUser) => {
      if (firebaseUser) {
        // Get additional user data from Firestore
        const additionalData = await authService.getUserData(firebaseUser.uid)
        setUser(firebaseUser)
        setUserData(additionalData)
      } else {
        setUser(null)
        setUserData(null)
      }
      setLoading(false)
    })

    return unsubscribe
  }, [])

  const signUp = async (email, password, userDataInput = {}) => {
    try {
      setLoading(true)
      const result = await authService.signUp(email, password, userDataInput)
      return { data: result, error: null }
    } catch (error) {
      return { data: null, error }
    } finally {
      setLoading(false)
    }
  }

  const signIn = async (email, password) => {
    try {
      setLoading(true)
      const result = await authService.signIn(email, password)
      if (result.userData) {
        setUserData(result.userData)
      }
      return { data: result, error: null }
    } catch (error) {
      return { data: null, error }
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    try {
      const result = await authService.signOut()
      setUserData(null)
      return { data: result, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  const updateProfile = async (updates) => {
    try {
      const result = await authService.updateUserProfile(updates)
      return { data: result, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  const resetPassword = async (email) => {
    try {
      const result = await authService.resetPassword(email)
      return { data: result, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  const resendEmailVerification = async () => {
    try {
      const result = await authService.resendEmailVerification()
      return { data: result, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  // Helper functions
  const isAuthenticated = () => authService.isAuthenticated()
  const isEmailVerified = () => authService.isEmailVerified()
  const getUserRole = () => userData?.userType || 'student'
  const hasRole = (role) => userData?.userType === role
  const isInstitute = () => userData?.userType === 'institute'
  const isStudent = () => userData?.userType === 'student'
  const isAdmin = () => userData?.userType === 'admin'

  const value = {
    user,
    userData,
    loading,
    signUp,
    signIn,
    signOut,
    updateProfile,
    resetPassword,
    resendEmailVerification,
    isAuthenticated,
    isEmailVerified,
    getUserRole,
    hasRole,
    isInstitute,
    isStudent,
    isAdmin
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthContext