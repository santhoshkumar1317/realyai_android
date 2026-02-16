import { initializeApp } from '@react-native-firebase/app';
import auth from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// Initialize Firebase
const firebaseConfig = {
  apiKey: 'AIzaSyCkZV070TR1NDm36fAe51a_Sn_kucoRL04',
  authDomain: 'project-ece70c83-40a7-456e-aef.firebaseapp.com',
  databaseURL:
    'https://project-ece70c83-40a7-456e-aef-default-rtdb.firebaseio.com',
  projectId: 'project-ece70c83-40a7-456e-aef',
  storageBucket: 'project-ece70c83-40a7-456e-aef.firebasestorage.app',
  messagingSenderId: '359874569846',
  appId: '1:359874569846:android:be43ef60fedb3e836c6157',
};

const app = initializeApp(firebaseConfig);

// Configure Google Sign-In
GoogleSignin.configure({
  webClientId:
    '359874569846-uf94he4ffljmugjpkq17toaeon8lflnf.apps.googleusercontent.com',
});

export { auth, GoogleSignin };
export default app;
