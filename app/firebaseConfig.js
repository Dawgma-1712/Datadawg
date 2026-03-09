"use client"; // optional, since it's imported in client components

import { initializeApp } from "firebase/app";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDPydgqfrpz-Bm45qyR1Omc4M6eVApzSGE",
  authDomain: "datadawg-4831e.firebaseapp.com",
  projectId: "datadawg-4831e",
  storageBucket: "datadawg-4831e.firebasestorage.app",
  messagingSenderId: "639810683098",
  appId: "1:639810683098:web:e5dc2e61207555ef6065e3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Enable offline persistence
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === "failed-precondition") {
    console.warn("Multiple tabs open; persistence only works in one tab");
  } else if (err.code === "unimplemented") {
    console.warn("Offline persistence not supported in this browser");
  }
});

export { db };