// app/api/auth/register/route.ts
import { NextResponse } from 'next/server';

const BASE_API = process.env.BASE_API;

export async function POST(request: Request) {
  try {
    const { email, password, firstName, lastName } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }


    // Proxy the request to your backend's register endpoint
    const response = await fetch(`${BASE_API}/api/users/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
        firstName,
        lastName,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('[Register] Backend registration failed:', data);
      
      // Pass through the error status and message from backend
      return NextResponse.json(
        { error: data.error || data.message || 'Registration failed' },
        { status: response.status }
      );
    }

    // Return success response
    return NextResponse.json(
      { 
        success: true,
        message: 'User created successfully',
        userId: data.userId || data.id || data._id 
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('[Register] Registration proxy error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}