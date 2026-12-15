'use client';
import { createAuthClient } from 'better-auth/react';

/** same origin: the auth routes live at /api/auth */
export const authClient = createAuthClient();
export const { useSession, signIn, signOut } = authClient;
