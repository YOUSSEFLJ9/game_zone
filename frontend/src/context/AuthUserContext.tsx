// AuthUserContext.tsx
'use client';

import React, { createContext, useContext, useState, useEffect } from "react";
import { fetchUser } from "@/app/(auth)/login/page";
import { useLoggedUserName } from "@/context/LoggedUserNameContext";
import { useLoggedUserId } from "@/context/UserIdContext";
import { useSelectedUserName } from "@/context/SelectedUserNameContext";
import { useSelectedUserId } from "@/context/SelectedUserId";
import { usePathname, useRouter } from "next/navigation";

// Pages that work without an account. The 2D Parcheesi game can run its rules
// in the browser, so guests (and static previews with no backend, such as
// Vercel) can open it without being sent to the login page.
const GUEST_PATHS = ["/gzone/games/parchisi/2d"];

interface AuthUserContextType {
  selectedUserId: number | null;
  selectedUserName: string | null;
  setSelectedUserId: (id: number | null) => void;
  setSelectedUserName: (name: string | null) => void;
}

const AuthUserContext = createContext<AuthUserContextType | undefined>(undefined);

export const AuthUserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const {selectedUserName, setSelectedUserName} = useSelectedUserName();
    const {selectedUserId, setSelectedUserId} = useSelectedUserId();
    const { setLoggedUserName } = useLoggedUserName();
    const { setLoggedUserId } = useLoggedUserId();
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const pathname = usePathname();

  useEffect(() => {
    async function checkAuth() {
      const user = await fetchUser();
      console.log("Fetched user in AuthUserProvider:", user);
      if (!user || !user.userName) {
        setSelectedUserId(0);
        setSelectedUserName(null);
        setLoggedUserName(null);
        setLoggedUserId(0);
        if (!GUEST_PATHS.some((p) => pathname?.startsWith(p))) router.push("/login");
      }else if (user && user.twoFARequired && !user.userName) {
        router.push("/twofa-verify");
      }else { 
        setLoggedUserName(user.userName);
        setSelectedUserName(user.userName);
        setSelectedUserId(user.id);
        setLoggedUserId(user.id);
      }
      setLoading(false);
    }
    checkAuth();
  } , []);

	if (loading) {
		return (
			<div className="h-screen flex items-center justify-center text-white">
			Loading...
			</div>
		);
	}

  return (
    <AuthUserContext.Provider value={{ selectedUserId, selectedUserName, setSelectedUserId, setSelectedUserName }}>
      {children}
    </AuthUserContext.Provider>
  );
};

export const useAuthUser = (): AuthUserContextType => {
  const context = useContext(AuthUserContext);
  if (!context) {
    throw new Error("useAuthUser must be used within an AuthUserProvider");
  }
  return context;
};