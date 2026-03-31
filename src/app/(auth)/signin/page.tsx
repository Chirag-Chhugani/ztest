"use client";

import { signIn, signOut, useSession } from "next-auth/react";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

const MAX_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

const SESSION_ERROR_MESSAGES: Record<string, string> = {
    SessionExpired: "⏱ Your session expired. Please sign in again.",
    SessionExpiring:
        "⚠️ Your session was about to expire. Please sign in again.",
    OAuthAccountNotLinked:
        "🔗 Please sign in with the same method you registered with.",
    Callback: "❌ Authentication failed. Please try again.",
};

// ─── Skeleton Dashboard Preview ───────────────────────────────────────────────
function DashboardSkeletonPreview() {
    const sidebarSections = [
        {
            label: "Manage",
            items: [
                "Dashboard",
                "Buckets",
                "Preview Manager",
                "Policies",
                "Access Keys",
            ],
        },
        { label: "Subusers", items: ["Subusers"] },
        { label: "Account", items: ["Billing", "Docs", "Support"] },
    ];

    return (
        <>
            <style>{`
                @keyframes shimmer {
                    0%   { background-position: -600px 0; }
                    100% { background-position:  600px 0; }
                }
                @keyframes fadeInRow {
                    from { opacity: 0; transform: translateX(-5px); }
                    to   { opacity: 1; transform: translateX(0); }
                }
                @keyframes floatCard {
                    0%,100% { transform: translateY(0px); }
                    50%     { transform: translateY(-8px); }
                }
                @keyframes toastIn {
                    from { opacity:0; transform:translateY(6px); }
                    to   { opacity:1; transform:translateY(0); }
                }
                .sk {
                    background: linear-gradient(90deg,#eff2f7 25%,#e3e8f0 50%,#eff2f7 75%);
                    background-size:600px 100%;
                    animation: shimmer 1.6s infinite linear;
                    border-radius:4px; display:block;
                }
                .sk-md {
                    background: linear-gradient(90deg,#e3e8f0 25%,#d5dce8 50%,#e3e8f0 75%);
                    background-size:600px 100%;
                    animation: shimmer 1.6s infinite linear;
                    border-radius:4px; display:block;
                }
                .fade-row { animation: fadeInRow 0.35s ease forwards; opacity:0; }
                .float-card { animation: floatCard 4s ease-in-out infinite; }
                .toast-in { animation: toastIn 0.4s ease 1.8s both; opacity:0; }
            `}</style>

            {/* Glow */}
            <div
                style={{
                    position: "absolute",
                    width: 360,
                    height: 360,
                    borderRadius: "50%",
                    background:
                        "radial-gradient(circle,rgba(73,123,255,0.15) 0%,transparent 70%)",
                    top: "50%",
                    left: "48%",
                    transform: "translate(-50%,-50%)",
                    pointerEvents: "none",
                    zIndex: 0,
                }}
            />

            <div
                className='float-card'
                style={{
                    width: "100%",
                    maxWidth: 520,
                    borderRadius: 18,
                    overflow: "hidden",
                    boxShadow:
                        "0 36px 80px rgba(73,123,255,0.16),0 12px 30px rgba(0,0,0,0.10),0 3px 8px rgba(0,0,0,0.05)",
                    background: "#fff",
                    position: "relative",
                    zIndex: 1,
                }}
            >
                {/* ── Top navbar ── */}
                <div
                    style={{
                        background: "#fff",
                        borderBottom: "1px solid #eaeef5",
                        padding: "8px 14px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        height: 46,
                    }}
                >
                    {/* Logo area */}
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 7,
                        }}
                    >
                        <Image
                            src='/Newlogo.png'
                            alt='Zata logo'
                            width={90}
                            height={26}
                            priority
                            style={{ objectFit: "contain" }}
                        />
                    </div>

                    {/* Right: user info + badge + icons + avatar */}
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                        }}
                    >
                        <span className='sk' style={{ width: 80, height: 8 }} />
                        <span style={{ color: "#d1d5db", fontSize: 10 }}>
                            •
                        </span>
                        <span
                            className='sk'
                            style={{ width: 100, height: 8 }}
                        />
                        {/* Active badge */}
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                                background: "#f0fdf4",
                                border: "1px solid #bbf7d0",
                                borderRadius: 20,
                                padding: "3px 8px",
                            }}
                        >
                            <div
                                style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: "50%",
                                    background: "#22c55e",
                                }}
                            />
                            <span
                                style={{
                                    fontSize: 9,
                                    color: "#16a34a",
                                    fontWeight: 600,
                                }}
                            >
                                Active
                            </span>
                        </div>
                        {/* Info icon */}
                        <div
                            style={{
                                width: 18,
                                height: 18,
                                borderRadius: "50%",
                                background: "#f1f5f9",
                                border: "1px solid #e2e8f0",
                            }}
                        />
                        {/* Avatar */}
                        <div
                            style={{
                                width: 22,
                                height: 22,
                                borderRadius: "50%",
                                background:
                                    "linear-gradient(135deg,#497BFF,#A541F9)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <span
                                style={{
                                    fontSize: 9,
                                    color: "#fff",
                                    fontWeight: 700,
                                }}
                            >
                                Z
                            </span>
                        </div>
                    </div>
                </div>

                {/* ── App body ── */}
                <div style={{ display: "flex", height: 360 }}>
                    {/* ── Sidebar ── */}
                    <div
                        style={{
                            width: 130,
                            background: "#fff",
                            borderRight: "1px solid #eaeef5",
                            padding: "10px 0",
                            flexShrink: 0,
                            display: "flex",
                            flexDirection: "column",
                            gap: 0,
                            overflowY: "hidden",
                        }}
                    >
                        {/* Menu toggle */}
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                padding: "4px 12px 10px",
                                borderBottom: "1px solid #f1f5f9",
                                marginBottom: 6,
                            }}
                        >
                            <span
                                className='sk-md'
                                style={{ width: 35, height: 9 }}
                            />
                            <div
                                style={{
                                    width: 14,
                                    height: 14,
                                    borderRadius: 3,
                                    background: "#e2e8f0",
                                }}
                            />
                        </div>

                        {sidebarSections.map((section, si) => (
                            <div key={si} style={{ marginBottom: 8 }}>
                                {/* Section label */}
                                <div style={{ padding: "2px 12px 5px" }}>
                                    <span
                                        className='sk'
                                        style={{ width: 45, height: 7 }}
                                    />
                                </div>
                                {/* Items */}
                                {section.items.map((item, ii) => (
                                    <div
                                        key={ii}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 7,
                                            padding: "5px 12px",
                                            background:
                                                si === 0 && ii === 1
                                                    ? "linear-gradient(to right,#eff4ff,#f5f0ff)"
                                                    : "transparent",
                                            borderRight:
                                                si === 0 && ii === 1
                                                    ? "2px solid #497BFF"
                                                    : "2px solid transparent",
                                        }}
                                    >
                                        <div
                                            style={{
                                                width: 11,
                                                height: 11,
                                                borderRadius: 3,
                                                background:
                                                    si === 0 && ii === 1
                                                        ? "#497BFF"
                                                        : "#cbd5e1",
                                                opacity:
                                                    si === 0 && ii === 1
                                                        ? 0.9
                                                        : 0.5,
                                                flexShrink: 0,
                                            }}
                                        />
                                        <span
                                            className='sk'
                                            style={{
                                                height: 8,
                                                width:
                                                    [
                                                        38, 42, 55, 32, 40, 42,
                                                        42, 28, 22, 32,
                                                    ][si * 5 + ii] || 36,
                                                background:
                                                    si === 0 && ii === 1
                                                        ? "linear-gradient(90deg,#c7d7ff 25%,#b8c8ff 50%,#c7d7ff 75%)"
                                                        : undefined,
                                            }}
                                        />
                                        {/* Arrow for active */}
                                        {si === 0 && ii === 1 && (
                                            <div
                                                style={{
                                                    marginLeft: "auto",
                                                    width: 6,
                                                    height: 6,
                                                    borderRight:
                                                        "1.5px solid #497BFF",
                                                    borderTop:
                                                        "1.5px solid #497BFF",
                                                    transform: "rotate(45deg)",
                                                    flexShrink: 0,
                                                }}
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>

                    {/* ── Main content ── */}
                    <div
                        style={{
                            flex: 1,
                            background: "#f8fafc",
                            overflow: "hidden",
                            position: "relative",
                        }}
                    >
                        {/* Page header */}
                        <div
                            style={{
                                background: "#fff",
                                borderBottom: "1px solid #eaeef5",
                                padding: "10px 14px",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 5,
                                }}
                            >
                                <span
                                    className='sk-md'
                                    style={{ width: 110, height: 12 }}
                                />
                                <span
                                    className='sk'
                                    style={{ width: 170, height: 8 }}
                                />
                            </div>
                            <div style={{ display: "flex", gap: 6 }}>
                                <div
                                    style={{
                                        height: 26,
                                        width: 90,
                                        borderRadius: 8,
                                        background:
                                            "linear-gradient(135deg,#497BFF,#A541F9)",
                                        boxShadow:
                                            "0 3px 8px rgba(73,123,255,0.3)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: 4,
                                    }}
                                >
                                    <span
                                        style={{
                                            fontSize: 10,
                                            color: "#fff",
                                            fontWeight: 700,
                                        }}
                                    >
                                        +
                                    </span>
                                    <div
                                        style={{
                                            width: 46,
                                            height: 6,
                                            borderRadius: 3,
                                            background: "rgba(255,255,255,0.7)",
                                        }}
                                    />
                                </div>
                                <div
                                    style={{
                                        height: 26,
                                        width: 62,
                                        borderRadius: 8,
                                        background: "#22c55e",
                                        boxShadow:
                                            "0 3px 8px rgba(34,197,94,0.3)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: 4,
                                    }}
                                >
                                    <div
                                        style={{
                                            width: 7,
                                            height: 7,
                                            borderRadius: "50%",
                                            border: "1.5px solid rgba(255,255,255,0.8)",
                                        }}
                                    />
                                    <div
                                        style={{
                                            width: 28,
                                            height: 6,
                                            borderRadius: 3,
                                            background: "rgba(255,255,255,0.7)",
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Table card */}
                        <div style={{ padding: "10px 12px" }}>
                            <div
                                style={{
                                    background: "#fff",
                                    borderRadius: 10,
                                    border: "1px solid #eaeef5",
                                    boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
                                    overflow: "hidden",
                                }}
                            >
                                {/* Bucket List header */}
                                <div
                                    style={{
                                        padding: "9px 12px",
                                        borderBottom: "1px solid #eaeef5",
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        background:
                                            "linear-gradient(to right,#fff,#fafbfd)",
                                    }}
                                >
                                    <span
                                        className='sk-md'
                                        style={{ width: 72, height: 11 }}
                                    />
                                    <span
                                        className='sk'
                                        style={{ width: 44, height: 9 }}
                                    />
                                </div>

                                {/* Search + filter */}
                                <div
                                    style={{
                                        padding: "7px 12px",
                                        borderBottom: "1px solid #f3f5f9",
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                    }}
                                >
                                    <div
                                        style={{
                                            width: 140,
                                            height: 22,
                                            borderRadius: 7,
                                            background: "#f3f5f9",
                                            border: "1px solid #eaeef5",
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 6,
                                            padding: "0 8px",
                                        }}
                                    >
                                        <span
                                            className='sk'
                                            style={{
                                                width: 8,
                                                height: 8,
                                                borderRadius: "50%",
                                            }}
                                        />
                                        <span
                                            className='sk'
                                            style={{ width: 70, height: 7 }}
                                        />
                                    </div>
                                    <div
                                        style={{
                                            display: "flex",
                                            gap: 5,
                                            alignItems: "center",
                                        }}
                                    >
                                        <span
                                            style={{
                                                fontSize: 9,
                                                color: "#9ca3af",
                                            }}
                                        >
                                            Filter:
                                        </span>
                                        <div
                                            style={{
                                                width: 38,
                                                height: 22,
                                                borderRadius: 6,
                                                background: "#f3f5f9",
                                                border: "1px solid #eaeef5",
                                            }}
                                        />
                                        <div
                                            style={{
                                                width: 34,
                                                height: 22,
                                                borderRadius: 6,
                                                background: "#f3f5f9",
                                                border: "1px solid #eaeef5",
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Column headers */}
                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns:
                                            "1.6fr 0.8fr 0.5fr 0.6fr 0.5fr 0.8fr 1.1fr 0.5fr",
                                        padding: "6px 12px",
                                        borderBottom: "1px solid #f3f5f9",
                                        background: "#fafbfd",
                                        gap: 3,
                                        alignItems: "center",
                                    }}
                                >
                                    {[80, 55, 36, 42, 32, 58, 75, 32].map(
                                        (w, i) => (
                                            <span
                                                key={i}
                                                className='sk'
                                                style={{ height: 7, width: w }}
                                            />
                                        )
                                    )}
                                </div>

                                {/* Rows */}
                                {[
                                    {
                                        delay: "0ms",
                                        color: "#22c55e",
                                        w: "68%",
                                    },
                                    {
                                        delay: "75ms",
                                        color: "#3b82f6",
                                        w: "52%",
                                    },
                                    {
                                        delay: "150ms",
                                        color: "#22c55e",
                                        w: "44%",
                                    },
                                    {
                                        delay: "225ms",
                                        color: "#ef4444",
                                        w: "60%",
                                    },
                                    {
                                        delay: "300ms",
                                        color: "#3b82f6",
                                        w: "50%",
                                    },
                                ].map((row, i) => (
                                    <div
                                        key={i}
                                        className='fade-row'
                                        style={{
                                            display: "grid",
                                            gridTemplateColumns:
                                                "1.6fr 0.8fr 0.5fr 0.6fr 0.5fr 0.8fr 1.1fr 0.5fr",
                                            alignItems: "center",
                                            padding: "7px 12px",
                                            borderBottom:
                                                i < 4
                                                    ? "1px solid #f7f9fc"
                                                    : "none",
                                            animationDelay: row.delay,
                                            gap: 3,
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 5,
                                            }}
                                        >
                                            <div
                                                style={{
                                                    width: 11,
                                                    height: 11,
                                                    borderRadius: 3,
                                                    background: row.color,
                                                    opacity: 0.8,
                                                    flexShrink: 0,
                                                    boxShadow: `0 1px 4px ${row.color}50`,
                                                }}
                                            />
                                            <span
                                                className='sk'
                                                style={{
                                                    height: 8,
                                                    width: row.w,
                                                }}
                                            />
                                        </div>
                                        {/* Disabled pill */}
                                        <div
                                            style={{
                                                width: 46,
                                                height: 14,
                                                borderRadius: 20,
                                                background: "#fef2f2",
                                                border: "1px solid #fecaca",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                            }}
                                        >
                                            <div
                                                style={{
                                                    width: 30,
                                                    height: 6,
                                                    borderRadius: 3,
                                                    background: "#fca5a5",
                                                }}
                                            />
                                        </div>
                                        <span
                                            className='sk'
                                            style={{ height: 8, width: 12 }}
                                        />
                                        <span
                                            className='sk'
                                            style={{ height: 8, width: 30 }}
                                        />
                                        <span
                                            className='sk'
                                            style={{ height: 8, width: 24 }}
                                        />
                                        <span
                                            className='sk'
                                            style={{ height: 8, width: 36 }}
                                        />
                                        <span
                                            className='sk'
                                            style={{ height: 8, width: "76%" }}
                                        />
                                        <div
                                            style={{ display: "flex", gap: 4 }}
                                        >
                                            {[
                                                "#cbd5e1",
                                                "#cbd5e1",
                                                "#fca5a5",
                                            ].map((c, j) => (
                                                <div
                                                    key={j}
                                                    style={{
                                                        width: 10,
                                                        height: 10,
                                                        borderRadius: 3,
                                                        background: c,
                                                        opacity: 0.75,
                                                    }}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                ))}

                                {/* Pagination */}
                                <div
                                    style={{
                                        padding: "7px 12px",
                                        borderTop: "1px solid #eaeef5",
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        background:
                                            "linear-gradient(to right,#fff,#fafbfd)",
                                    }}
                                >
                                    <span
                                        className='sk'
                                        style={{ width: 90, height: 7 }}
                                    />
                                    <div
                                        style={{
                                            display: "flex",
                                            gap: 4,
                                            alignItems: "center",
                                        }}
                                    >
                                        <div
                                            style={{
                                                width: 44,
                                                height: 18,
                                                borderRadius: 6,
                                                background: "#f3f5f9",
                                                border: "1px solid #eaeef5",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                            }}
                                        >
                                            <span
                                                style={{
                                                    fontSize: 8,
                                                    color: "#9ca3af",
                                                }}
                                            >
                                                ‹ Prev
                                            </span>
                                        </div>
                                        <div
                                            style={{
                                                width: 18,
                                                height: 18,
                                                borderRadius: 6,
                                                background:
                                                    "linear-gradient(135deg,#497BFF,#A541F9)",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                boxShadow:
                                                    "0 2px 5px rgba(73,123,255,0.4)",
                                            }}
                                        >
                                            <span
                                                style={{
                                                    fontSize: 8,
                                                    color: "#fff",
                                                    fontWeight: 700,
                                                }}
                                            >
                                                1
                                            </span>
                                        </div>
                                        <div
                                            style={{
                                                width: 38,
                                                height: 18,
                                                borderRadius: 6,
                                                background: "#f3f5f9",
                                                border: "1px solid #eaeef5",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                            }}
                                        >
                                            <span
                                                style={{
                                                    fontSize: 8,
                                                    color: "#9ca3af",
                                                }}
                                            >
                                                Next ›
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Toast */}
                        <div
                            className='toast-in'
                            style={{
                                position: "absolute",
                                bottom: 10,
                                right: 10,
                                background: "#fff",
                                border: "1px solid #eaeef5",
                                borderRadius: 9,
                                padding: "7px 11px",
                                display: "flex",
                                alignItems: "center",
                                gap: 7,
                                boxShadow: "0 6px 18px rgba(0,0,0,0.09)",
                            }}
                        >
                            <div
                                style={{
                                    width: 16,
                                    height: 16,
                                    borderRadius: "50%",
                                    background:
                                        "linear-gradient(135deg,#22c55e,#16a34a)",
                                    boxShadow: "0 2px 5px rgba(34,197,94,0.4)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    flexShrink: 0,
                                }}
                            >
                                <svg
                                    width='8'
                                    height='6'
                                    viewBox='0 0 8 6'
                                    fill='none'
                                >
                                    <path
                                        d='M1 3L3 5L7 1'
                                        stroke='white'
                                        strokeWidth='1.5'
                                        strokeLinecap='round'
                                        strokeLinejoin='round'
                                    />
                                </svg>
                            </div>
                            <span
                                className='sk'
                                style={{ width: 95, height: 7 }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Caption */}
            {/* <div style={{ textAlign:"center", marginTop:20, position:"relative", zIndex:1 }}>
                <p style={{
                    fontSize:12, color:"rgba(100,116,139,0.75)", fontWeight:500,
                    letterSpacing:"0.02em",
                    display:"flex", alignItems:"center", justifyContent:"center", gap:8,
                }}>
                    <span style={{ width:18, height:1, background:"rgba(100,116,139,0.3)", display:"inline-block" }}/>
                    Your storage dashboard, waiting
                    <span style={{ width:18, height:1, background:"rgba(100,116,139,0.3)", display:"inline-block" }}/>
                </p>
            </div> */}
        </>
    );
}

// ─── Sign In Page ──────────────────────────────────────────────────────────────
export default function SignInPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const registered = searchParams.get("registered");
    const error = searchParams.get("error");

    const { status } = useSession();

    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [formError, setFormError] = useState("");
    const [sessionMessage] = useState(
        error ? SESSION_ERROR_MESSAGES[error] || "" : ""
    );
    const [isLoading, setIsLoading] = useState(false);
    const [attempts, setAttempts] = useState(0);
    const [lockedUntil, setLockedUntil] = useState<Date | null>(null);
    const emailSent = searchParams.get("emailSent");
    const sentEmail = searchParams.get("email");

    const handleIdentifierChange = (e: React.ChangeEvent<HTMLInputElement>) =>
        setIdentifier(e.target.value);

    const getRemainingLockoutMins = () =>
        lockedUntil
            ? Math.ceil((lockedUntil.getTime() - Date.now()) / 60000)
            : 0;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (lockedUntil && new Date() < lockedUntil) {
            setFormError(
                `Too many failed attempts. Try again in ${getRemainingLockoutMins()} minute(s).`
            );
            return;
        }
        setIsLoading(true);
        setFormError("");
        try {
            if (status === "authenticated") await signOut({ redirect: false });
            const result = await signIn("keycloak", {
                email: identifier,
                password,
                redirect: false,
                callbackUrl: searchParams.get("callbackUrl") || "/",
            });
            if (result?.error) {
                const n = attempts + 1;
                setAttempts(n);
                if (n >= MAX_ATTEMPTS) {
                    setLockedUntil(
                        new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
                    );
                    setFormError(
                        `Too many failed attempts. Account locked for ${LOCKOUT_MINUTES} minutes.`
                    );
                } else {
                    setFormError(
                        `Invalid email/username or password. ${MAX_ATTEMPTS - n} attempt(s) remaining.`
                    );
                }
            } else if (result?.url) {
                router.push(result.url);
            } else {
                router.push("/");
            }
        } catch (err) {
            console.error("Sign in exception:", err);
            setFormError("An unexpected error occurred. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    if (status === "loading") {
        return (
            <div className='min-h-screen flex items-center justify-center bg-gray-100'>
                <svg
                    className='animate-spin h-8 w-8 text-blue-600'
                    xmlns='http://www.w3.org/2000/svg'
                    fill='none'
                    viewBox='0 0 24 24'
                >
                    <circle
                        className='opacity-25'
                        cx='12'
                        cy='12'
                        r='10'
                        stroke='currentColor'
                        strokeWidth='4'
                    />
                    <path
                        className='opacity-75'
                        fill='currentColor'
                        d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
                    />
                </svg>
            </div>
        );
    }

    return (
        <div
            className='fixed inset-0 overflow-y-auto'
            style={{
                backgroundImage: "url(/registerBg.png)",
                backgroundSize: "cover",
                backgroundPosition: "center",
            }}
        >
            <div className='flex min-h-screen w-full items-center justify-center'>
                {/* Left panel */}
                <div className='hidden lg:flex lg:w-1/2 items-center justify-center relative lg:mb-20'>
                    <div
                        style={{
                            position: "relative",
                            width: "100%",
                            maxWidth: 530,
                            padding: "0 0px",
                        }}
                        className='xl:ml-40 2xl:ml-80'
                    >
                        {/* Logo above card - desktop only */}
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "center",
                                marginBottom: 20,
                                marginRight: 25,
                            }}
                        >
                            <Image
                                src='/Newlogo.png'
                                alt='Site logo'
                                width={200}
                                height={46}
                                priority
                            />
                        </div>
                        <h1 className='font-montserrat font-semibold text-2xl leading-[30px] tracking-[0.04em] uppercase ml-20 mb-8'>
                            Secure, scalable{" "}
                            <span className='bg-gradient-to-r from-[#497BFF] to-[#A541F9] bg-clip-text text-transparent'>
                                object storage
                            </span>{" "}
                            for everyone.
                        </h1>
                        <DashboardSkeletonPreview />
                    </div>
                </div>

                {/* Right panel */}
                <div className='w-full lg:w-1/2 flex items-center justify-center px-2'>
                    <div className='w-full max-w-[450px] bg-white rounded-2xl px-8 py-10 shadow-lg mx-4'>
                        <div className='flex lg:hidden items-center justify-center mb-5'>
                            <Image
                                src='/Newlogo.png'
                                alt='Site logo'
                                width={150}
                                height={36}
                                priority
                            />
                        </div>

                        <div className='text-left space-y-2'>
                            <h2 className='text-2xl font-semibold text-gray-900 tracking-tight'>
                                Sign in
                            </h2>
                            <p className='text-base text-gray-600'>
                                Enter credentials to log in and secure your
                                cloud storage.
                            </p>
                        </div>

                        {registered && (
                            <div className='rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2 mt-6'>
                                <span className='text-emerald-500'>✓</span>
                                <p className='text-sm text-emerald-700'>
                                    Account created successfully! Please sign
                                    in.
                                </p>
                            </div>
                        )}
                        {sessionMessage && (
                            <div className='rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 mt-6'>
                                <p className='text-sm text-amber-800 text-center'>
                                    {sessionMessage}
                                </p>
                            </div>
                        )}
                        {formError && (
                            <div className='rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-start gap-2 mt-6'>
                                <span className='text-red-400 mt-0.5'>⚠</span>
                                <p className='text-sm text-red-700'>
                                    {formError}
                                </p>
                            </div>
                        )}

                        <form
                            className='space-y-5 mt-6'
                            onSubmit={handleSubmit}
                        >
                            <div className='w-full space-y-2'>
                                {emailSent && (
                                    <div className='rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-start gap-2 mt-6'>
                                        <span className='text-emerald-500 mt-0.5'>
                                            ✓
                                        </span>
                                        <p className='text-sm text-emerald-700'>
                                            We&apos;ve sent a password reset
                                            link to{" "}
                                            {sentEmail && (
                                                <span className='font-semibold'>
                                                    {sentEmail}
                                                </span>
                                            )}
                                            . Check your inbox and follow the
                                            instructions.
                                        </p>
                                    </div>
                                )}
                                <label
                                    htmlFor='identifier'
                                    className='block text-sm font-semibold text-gray-900'
                                >
                                    Username or email
                                </label>
                                <div className='relative group w-full'>
                                    <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                        <svg
                                            className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition'
                                            fill='none'
                                            stroke='currentColor'
                                            viewBox='0 0 24 24'
                                        >
                                            <path
                                                strokeLinecap='round'
                                                strokeLinejoin='round'
                                                strokeWidth={1.5}
                                                d='M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z'
                                            />
                                        </svg>
                                    </div>
                                    <input
                                        id='identifier'
                                        name='identifier'
                                        type='text'
                                        autoComplete='username'
                                        required
                                        className='w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm'
                                        value={identifier}
                                        onChange={handleIdentifierChange}
                                        disabled={isLoading}
                                        placeholder='Enter your Username or Email'
                                    />
                                </div>
                            </div>

                            <div className='w-full space-y-2'>
                                <div className='flex items-center justify-between'>
                                    <label
                                        htmlFor='password'
                                        className='block text-sm font-semibold text-gray-900'
                                    >
                                        Password
                                    </label>
                                    <Link
                                        href='/forgot-password'
                                        className='text-sm font-medium text-blue-600 hover:text-blue-500 transition'
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                                <div className='relative group w-full'>
                                    <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                        <svg
                                            className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition'
                                            fill='none'
                                            stroke='currentColor'
                                            viewBox='0 0 24 24'
                                        >
                                            <path
                                                strokeLinecap='round'
                                                strokeLinejoin='round'
                                                strokeWidth={1.5}
                                                d='M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z'
                                            />
                                        </svg>
                                    </div>
                                    <input
                                        id='password'
                                        name='password'
                                        type={
                                            showPassword ? "text" : "password"
                                        }
                                        autoComplete='current-password'
                                        required
                                        placeholder='••••••••'
                                        className='w-full pl-10 pr-11 py-3 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm'
                                        value={password}
                                        onChange={e =>
                                            setPassword(e.target.value)
                                        }
                                        disabled={isLoading}
                                    />
                                    <button
                                        type='button'
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
                                        className='absolute cursor-pointer inset-y-0 right-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none transition'
                                        tabIndex={-1}
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                    >
                                        {showPassword ? (
                                            <svg
                                                xmlns='http://www.w3.org/2000/svg'
                                                className='h-4 w-4'
                                                fill='none'
                                                viewBox='0 0 24 24'
                                                stroke='currentColor'
                                            >
                                                <path
                                                    strokeLinecap='round'
                                                    strokeLinejoin='round'
                                                    strokeWidth={2}
                                                    d='M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21'
                                                />
                                            </svg>
                                        ) : (
                                            <svg
                                                xmlns='http://www.w3.org/2000/svg'
                                                className='h-4 w-4'
                                                fill='none'
                                                viewBox='0 0 24 24'
                                                stroke='currentColor'
                                            >
                                                <path
                                                    strokeLinecap='round'
                                                    strokeLinejoin='round'
                                                    strokeWidth={2}
                                                    d='M15 12a3 3 0 11-6 0 3 3 0 016 0z'
                                                />
                                                <path
                                                    strokeLinecap='round'
                                                    strokeLinejoin='round'
                                                    strokeWidth={2}
                                                    d='M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'
                                                />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            </div>

                            <button
                                type='submit'
                                disabled={
                                    isLoading ||
                                    !identifier ||
                                    !password ||
                                    (!!lockedUntil && new Date() < lockedUntil)
                                }
                                className='w-full cursor-pointer mt-8 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed'
                            >
                                {isLoading ? (
                                    <>
                                        <svg
                                            className='animate-spin h-4 w-4 text-white'
                                            xmlns='http://www.w3.org/2000/svg'
                                            fill='none'
                                            viewBox='0 0 24 24'
                                        >
                                            <circle
                                                className='opacity-25'
                                                cx='12'
                                                cy='12'
                                                r='10'
                                                stroke='currentColor'
                                                strokeWidth='4'
                                            />
                                            <path
                                                className='opacity-75'
                                                fill='currentColor'
                                                d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
                                            />
                                        </svg>
                                        Signing in...
                                    </>
                                ) : (
                                    <>
                                        Sign in
                                        <svg
                                            className='w-4 h-4'
                                            fill='none'
                                            stroke='currentColor'
                                            viewBox='0 0 24 24'
                                        >
                                            <path
                                                strokeLinecap='round'
                                                strokeLinejoin='round'
                                                strokeWidth={2.5}
                                                d='M17 8l4 4m0 0l-4 4m4-4H3'
                                            />
                                        </svg>
                                    </>
                                )}
                            </button>
                        </form>

                        <div className='relative flex items-center gap-3 mt-6'>
                            <div className='flex-1 h-px bg-gray-100' />
                            <span className='text-xs text-gray-400 font-medium'>
                                or
                            </span>
                            <div className='flex-1 h-px bg-gray-100' />
                        </div>

                        <p className='text-center text-sm text-gray-500 mt-6'>
                            Don&apos;t have an account?{" "}
                            <Link
                                href='/signup'
                                className='font-semibold text-blue-600 hover:text-blue-500 transition'
                            >
                                Create an account
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
