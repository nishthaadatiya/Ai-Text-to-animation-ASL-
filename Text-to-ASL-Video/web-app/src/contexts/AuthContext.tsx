import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  fullName?: string;
  username?: string;
}

interface AuthContextType {
  user: User | null;
  signUp: (email: string, password: string, fullName?: string, username?: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<{ error: any }>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

// Local Storage Auth (replaces Supabase)
export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session in localStorage
    const storedUser = localStorage.getItem('asl_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('asl_user');
      }
    }
    setLoading(false);
  }, []);

  const signUp = async (email: string, password: string, fullName?: string, username?: string) => {
    try {
      // Store user in localStorage
      const users = JSON.parse(localStorage.getItem('asl_users') || '[]');
      
      // Check if user already exists
      if (users.find((u: any) => u.email === email)) {
        return { error: { message: 'User already exists' } };
      }

      const newUser: User = {
        id: Date.now().toString(),
        email,
        fullName,
        username
      };

      users.push({ ...newUser, password }); // Store password (in real app, hash it!)
      localStorage.setItem('asl_users', JSON.stringify(users));
      localStorage.setItem('asl_user', JSON.stringify(newUser));
      setUser(newUser);

      return { error: null };
    } catch (error) {
      return { error: { message: 'Sign up failed' } };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const users = JSON.parse(localStorage.getItem('asl_users') || '[]');
      const foundUser = users.find((u: any) => u.email === email && u.password === password);

      if (!foundUser) {
        return { error: { message: 'Invalid credentials' } };
      }

      const { password: _, ...userWithoutPassword } = foundUser;
      localStorage.setItem('asl_user', JSON.stringify(userWithoutPassword));
      setUser(userWithoutPassword);

      return { error: null };
    } catch (error) {
      return { error: { message: 'Sign in failed' } };
    }
  };

  const signOut = async () => {
    localStorage.removeItem('asl_user');
    setUser(null);
    return { error: null };
  };

  const value = {
    user,
    signUp,
    signIn,
    signOut,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
