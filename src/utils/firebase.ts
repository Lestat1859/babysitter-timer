// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: import.meta.env.REACT_APP_FIREBASE_API_KEY,
    authDomain: import.meta.env.REACT_APP_FIREBASE_AUTHDOMAIN,
    projectId: import.meta.env.REACT_APP_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.REACT_APP_FIREBASE_APP_ID,
    databaseURL: import.meta.env.REACT_APP_FIREBASE_DATABASE_URL,
    measurementId: import.meta.env.REACT_APP_MEASUREMENT_ID

};
// Initialize Firebase
export const firebaseApp = initializeApp(firebaseConfig);
// Public site key registered for the two Firebase Hosting domains.
if (import.meta.env.PROD && firebaseConfig.projectId === "babysitting-timer" &&
    ["babysitting-timer.web.app", "babysitting-timer.firebaseapp.com"].includes(location.hostname)) {
    initializeAppCheck(firebaseApp, {
        provider: new ReCaptchaEnterpriseProvider("6Lfss1IuAAAAAA-SBzuhFWkN5UWg2nEJK8zHvvyx"),
        isTokenAutoRefreshEnabled: true,
    });
}

export const firebaseAuth = getAuth(firebaseApp);
export const firebaseDatabase = getDatabase(firebaseApp);
export const fireBaseAnalytics = getAnalytics();

//const analytics = getAnalytics(firebaseApp);