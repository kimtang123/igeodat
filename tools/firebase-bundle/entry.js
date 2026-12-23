export { initializeApp } from "firebase/app";
export { getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider,
         signInWithPopup, linkWithPopup, signOut } from "firebase/auth";
export { getFirestore, doc, getDoc, collection, setDoc, getDocs, query, where,
         writeBatch } from "firebase/firestore/lite";
