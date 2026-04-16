import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth } from './firebase';
import { createUserProfile } from './users';
import type { UserRole } from '../types/models';

export async function registerUser(
  email: string,
  password: string,
  role: UserRole,
): Promise<void> {
  const credentials = await createUserWithEmailAndPassword(auth, email, password);
  await createUserProfile(credentials.user.uid, email, role);
}

export async function loginUser(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email, password);
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}