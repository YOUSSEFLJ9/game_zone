'use client'
import { JSX } from "react";
import { useEffect } from "react";
import { useLoggedUserName } from "@/context/LoggedUserNameContext";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlowGraphConsoleLogBlock } from "@babylonjs/core";
import { fetchUser } from "@/utils/fetchUser";
import { AUTH_UNAVAILABLE_MESSAGE, readAuthResponse } from "@/utils/authResponse";
import { HOST } from "@/utils/Hostname";

export default function SignupPage() {
 
    const router = useRouter();
    
    const [userName, setUserName] = useState("");
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [ isLoading, setIsLoading ] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");

    // check if already logged in
    useEffect(() => {
      async function checkAuth() {
        const user = await fetchUser();
        if (user && user.userName) {
          router.push("/gzone");
          return; 
        } else {
          setIsLoading(false);
        }
      }
      checkAuth();
    }, []);
    
  
    if (isLoading) {
      return (
        <div className="h-screen flex items-center justify-center text-white">
        Loading...
        </div>
      );
    }

    const handleGoogle = () => {
      window.location.href = `${HOST}/api/auth/login/google`;
    };


    const handleSubmit = async () => {
        try {
            console.log("Attempting registration with", { userName, fullName, email });
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userName, fullName, email, password
                })
            });

            const { data: err, unavailable } = await readAuthResponse(res);
            if (unavailable) {
                setErrorMsg(AUTH_UNAVAILABLE_MESSAGE);
                return;
            }
            if (!res.ok) {
                const cleanMessage = err.message?.replace(/^body\//, "") || "Failed to register";
                setErrorMsg(cleanMessage);
                throw new Error(err.message || "Failed to register");
            }
            router.push("/login");
            
        } catch (error) {
            console.error("Error during signup:", error);
            // fetch itself failed (no network or no server): say so on the form.
            if (error instanceof TypeError) setErrorMsg(AUTH_UNAVAILABLE_MESSAGE);
        }
    }

  return (
    <div
      className="min-h-screen bg-cover bg-center flex items-center justify-center"
    >
      {/* Card */}
      <div className="bg-gray-800/40 backdrop-blur-md p-6 shadow-xl border border-white/20  rounded-2xl w-full max-w-md">
        {/* Logo */}


        <div className="flex flex-col items-center mb-6">
          <img src="/logo.png" alt="Logo" className="w-40 h-auto" />
          <h1 className="text-white text-2xl font-bold mt-4">Sign up</h1>
          {errorMsg && (
              <p className="text-[#FFB700] bg-[#1CBABA]/30 text-sm text-center mt-5 p-2 rounded-2xl">{errorMsg}</p>
          )}
        </div>

        {/* Form */}
        <form className="space-y-4">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-1/2 px-3 py-2 rounded-md border border-gray-600 bg-transparent text-white focus:outline-none focus:border-white"
            />
            <input
              type="text"
              placeholder="User name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-1/2 px-3 py-2 rounded-md border border-gray-600 bg-transparent text-white focus:outline-none focus:border-white"
            />
          </div>
          <input
            type="email"
            placeholder="mail@abc.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-gray-600 bg-transparent text-white focus:outline-none focus:border-white"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-gray-600 bg-transparent text-white focus:outline-none focus:border-white"
          />

          <button
            type="submit"
            onClick={(e) => {
                e.preventDefault();
                handleSubmit();
            }}
            className="w-full bg-white text-black font-semibold py-2 rounded-md hover:bg-gray-200 transition"
          >
            Sign up
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-2 my-4">
          <hr className="flex-grow border-gray-600" />
          <span className="text-gray-400 text-sm">or</span>
          <hr className="flex-grow border-gray-600" />
        </div>

        {/* Social Logins */}
        <button className="w-full flex items-center justify-center gap-2 border border-gray-600 text-white py-2 rounded-md hover:bg-[#1CBABA]/50 transition mb-2"
            onClick={handleGoogle}
        >
          Continue with Google
        </button>


        {/* Sign in link */}
        <p className="text-center text-gray-400 text-sm mt-4">
          Already have an account?{" "}
          <Link href="/login" className="text-[#1CBABA] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
