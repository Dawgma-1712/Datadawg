"use client"; // optional, since it's imported in client components

import { initializeApp } from "firebase/app";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBfy4llsW9QgMCI6uEMXlRkJWrcqYox2aY",
  authDomain: "datadawg-94a2b.firebaseapp.com",
  projectId: "datadawg-94a2b",
  storageBucket: "datadawg-94a2b.firebasestorage.app",
  messagingSenderId: "1028279574736",
  appId: "1:1028279574736:web:5e80a7e0694244033d7ed5"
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
