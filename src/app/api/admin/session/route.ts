import { NextRequest, NextResponse } from 'next/server'
import { isAdminConfigured, isAuthedRequest } from '@/lib/admin-auth'

export async function GET(request: NextRequest) {
  return NextResponse.json({
    authed: isAuthedRequest(request),
    configured: isAdminConfigured(),
  })
}
