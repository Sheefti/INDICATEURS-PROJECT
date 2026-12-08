"use client";

import {useEffect, useState} from "react";
import {useRouter} from "next/navigation";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminGuard({children}) {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        const verify =
            async () => {
                const token = sessionStorage.getItem("admin-token");
                if (!token) {
                    setLoading(false);
                    router.replace("/administration");
                    return;
                }

                try {
                    const response = await fetch(API_BASE_URL+"/auth/verify", {headers: {Authorization: `Bearer ${token}`}});
                    if (!response.ok) {
                        sessionStorage.removeItem("admin-token");
                        router.replace("/administration");
                        return;
                    }

                    setLoading(false);
                } catch {
                    sessionStorage.removeItem("admin-token");
                    router.replace("/administration");
                }
            };
        verify();
    }, [router]);
    if (loading) {
        return (<div className="adminLoading"> Vérification... </div>);
    }
    return children;
}