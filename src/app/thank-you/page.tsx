// app/thank-you/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle } from 'lucide-react';
import  Link  from 'next/link';

export default function ThankYouPage() {
  const router = useRouter();
  const [countdown, setCountdown] = useState(3);
  
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:5174';

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          window.location.href = baseUrl;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8"
    style={{
                backgroundImage: "url(/registerBg.png)",
                backgroundSize: "cover",
                backgroundPosition: "center",
            }}>
      <div className="max-w-md w-full text-center">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <div className="flex justify-center mb-4">
            <CheckCircle className="w-16 h-16 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Thank You for Signing Up!
          </h2>
          <p className="text-gray-600 mb-6">
            Your account has been created successfully.
          </p>
          
          {/* Countdown */}
          <div className="mb-4">
            <div className="text-4xl font-bold text-blue-600 mb-2">{countdown}</div>
            <p className="text-sm text-gray-500">
              Redirecting to home page in {countdown} second{countdown !== 1 ? 's' : ''}...
            </p>
          </div>

          {/* <div className="space-y-3">
            <button
              onClick={() => window.location.href = baseUrl}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-2 px-4 rounded-md font-medium hover:opacity-90 transition-opacity"
            >
              Go to Home Page Now
            </button>
            
            <Link
              href="/signin"
              className="block text-blue-600 hover:text-blue-800 font-medium"
            >
              Sign in to your account
            </Link>
          </div> */}
        </div>
      </div>
    </div>
  );
}









