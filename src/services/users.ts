import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import type { AppUser, UserRole } from '../types/models';

export async function createUserProfile(
  uid: string,
  email: string,
  role: UserRole,
): Promise<void> {
  await setDoc(doc(db, 'users', uid), {
    uid,
    email,
    role,
    createdAt: new Date().toISOString(),
  });
}

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const snapshot = await getDoc(doc(db, 'users', uid));

  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as AppUser;
}

export async function getServiceAssignableUsers(): Promise<AppUser[]> {
  const usersQuery = query(
    collection(db, 'users'),
    where('role', 'in', ['staff', 'admin']),
  );

  const snapshot = await getDocs(usersQuery);

  return snapshot.docs.map((document) => document.data() as AppUser);
}