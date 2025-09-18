// Firebase Authentication service
import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification
} from 'firebase/auth';

import { auth } from '../lib/firebase';

class AuthService {
  constructor() {
    this.currentUser = null;
    this.authStateListeners = [];
    this.initializeAuthListener();
  }

  // Initialize auth state listener
  initializeAuthListener() {
    onAuthStateChanged(auth, (user) => {
      this.currentUser = user;
      // Notify all listeners
      this.authStateListeners.forEach(callback => callback(user));
    });
  }

  // Add auth state change listener
  onAuthStateChange(callback) {
    this.authStateListeners.push(callback);
    // Return unsubscribe function
    return () => {
      this.authStateListeners = this.authStateListeners.filter(cb => cb !== callback);
    };
  }

  // Sign up with email and password
  async signUp(email, password, userData = {}) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Update Firebase profile
      if (userData.displayName) {
        await updateProfile(user, {
          displayName: userData.displayName,
          photoURL: userData.photoURL || null
        });
      }

      // Store additional user data in Firestore
      if (userData.userType || userData.instituteData || userData.studentData) {
        await this.storeUserData(user.uid, {
          email: user.email,
          displayName: userData.displayName,
          userType: userData.userType || 'student',
          phone: userData.phone,
          createdAt: new Date().toISOString(),
          ...userData
        });
      }

      // Send email verification
      await sendEmailVerification(user);

      return { 
        user, 
        userData: userData,
        message: 'Account created successfully! Please check your email to verify your account.' 
      };
    } catch (error) {
      console.error('Error signing up:', error);
      throw this.handleAuthError(error);
    }
  }

  // Sign in with email and password
  async signIn(email, password) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Get additional user data from Firestore
      const userData = await this.getUserData(user.uid);
      
      return { 
        user,
        userData,
        message: 'Signed in successfully!'
      };
    } catch (error) {
      console.error('Error signing in:', error);
      throw this.handleAuthError(error);
    }
  }

  // Sign out
  async signOut() {
    try {
      await signOut(auth);
      this.currentUser = null;
      return { message: 'Signed out successfully!' };
    } catch (error) {
      console.error('Error signing out:', error);
      throw this.handleAuthError(error);
    }
  }

  // Update user profile
  async updateUserProfile(updates) {
    if (!this.currentUser) {
      throw new Error('No authenticated user');
    }

    try {
      // Update Firebase profile
      if (updates.displayName || updates.photoURL) {
        await updateProfile(this.currentUser, {
          displayName: updates.displayName || this.currentUser.displayName,
          photoURL: updates.photoURL || this.currentUser.photoURL
        });
      }

      return { 
        user: this.currentUser,
        message: 'Profile updated successfully!'
      };
    } catch (error) {
      console.error('Error updating profile:', error);
      throw this.handleAuthError(error);
    }
  }

  // Send password reset email
  async resetPassword(email) {
    try {
      await sendPasswordResetEmail(auth, email);
      return { message: 'Password reset email sent! Check your inbox.' };
    } catch (error) {
      console.error('Error sending password reset email:', error);
      throw this.handleAuthError(error);
    }
  }

  // Resend email verification
  async resendEmailVerification() {
    if (!this.currentUser) {
      throw new Error('No authenticated user');
    }

    try {
      await sendEmailVerification(this.currentUser);
      return { message: 'Verification email sent! Check your inbox.' };
    } catch (error) {
      console.error('Error sending verification email:', error);
      throw this.handleAuthError(error);
    }
  }

  // Get current user
  getCurrentUser() {
    return this.currentUser;
  }

  // Check if user is authenticated
  isAuthenticated() {
    return !!this.currentUser;
  }

  // Check if email is verified
  isEmailVerified() {
    return this.currentUser?.emailVerified || false;
  }

  // Store user data in Firestore
  async storeUserData(uid, userData) {
    try {
      const { doc, setDoc } = await import('firebase/firestore');
      const { db } = await import('../lib/firebase');
      
      await setDoc(doc(db, 'users', uid), userData);
      return userData;
    } catch (error) {
      console.error('Error storing user data:', error);
      throw error;
    }
  }

  // Get user data from Firestore
  async getUserData(uid) {
    try {
      const { doc, getDoc } = await import('firebase/firestore');
      const { db } = await import('../lib/firebase');
      
      const docRef = doc(db, 'users', uid);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return docSnap.data();
      } else {
        return null;
      }
    } catch (error) {
      console.error('Error getting user data:', error);
      return null;
    }
  }

  // Update user data in Firestore
  async updateUserData(uid, updates) {
    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      const { db } = await import('../lib/firebase');
      
      const docRef = doc(db, 'users', uid);
      await updateDoc(docRef, {
        ...updates,
        updatedAt: new Date().toISOString()
      });
      
      return updates;
    } catch (error) {
      console.error('Error updating user data:', error);
      throw error;
    }
  }

  // Handle Firebase auth errors
  handleAuthError(error) {
    const errorMessages = {
      'auth/user-not-found': 'No account found with this email address.',
      'auth/wrong-password': 'Incorrect password. Please try again.',
      'auth/email-already-in-use': 'An account with this email already exists.',
      'auth/weak-password': 'Password should be at least 6 characters long.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/user-disabled': 'This account has been disabled.',
      'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
      'auth/network-request-failed': 'Network error. Please check your connection.',
      'auth/invalid-credential': 'Invalid email or password. Please try again.'
    };

    const message = errorMessages[error.code] || error.message || 'An unexpected error occurred.';
    return new Error(message);
  }
}

// Export singleton instance
export const authService = new AuthService();
export default authService;