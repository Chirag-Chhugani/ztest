import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    output: 'standalone',
    async rewrites() {
        return [
            {
                source: "/realms/:path*",
                destination: "https://test.neev.work/realms/:path*",
            },
        ];
    },
    // async rewrites() {
    //     return [
    //         {
    //             source: "/api/:path((?!auth).*)",
    //             destination: process.env.SERVER_BASE_URL
    //                 ? `${process.env.SERVER_BASE_URL}/api/:path*`
    //                 : "http://localhost:3002/api/:path*",
    //         },
    //     ];
    // },
};

export default nextConfig;
