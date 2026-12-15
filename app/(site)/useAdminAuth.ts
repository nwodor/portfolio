"use client";

import { useEffect, useState } from "react";
import { getApps, initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signOut, type User } from "firebase/auth";
import { firebaseConfig, isOwnerEmail } from "../blog-data";

export function useAdminAuth(): { user: User | null } {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let unsubscribe = () => {};

    try {
      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      const auth = getAuth(app);
      unsubscribe = onAuthStateChanged(
        auth,
        (nextUser) => {
          if (nextUser && !isOwnerEmail(nextUser.email)) {
            void signOut(auth);
            setUser(null);
            return;
          }
          setUser(nextUser);
        },
        () => {
          setUser(null);
        },
      );
    } catch {
      // Stay signed out. A failed init must not invent a user.
    }

    return () => unsubscribe();
  }, []);

  return { user };
}
