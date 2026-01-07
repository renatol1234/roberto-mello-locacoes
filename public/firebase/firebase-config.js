// Configuração do Firebase
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBFgLMCVrEnWRgnzfxzJ4UjAMSthq2twU0",
  authDomain: "batepapo-4275a.firebaseapp.com",
  databaseURL: "https://batepapo-4275a.firebaseio.com",
  projectId: "batepapo-4275a",
  storageBucket: "batepapo-4275a.appspot.com",
  messagingSenderId: "604812169447",
  appId: "1:604812169447:web:432ebc0826697d0b859242",
  measurementId: "G-5134VLR886"
};

// firebase/firebase-config.js
// Usando CDN compatível com navegadores (não ES6 modules)

// Inicializar Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Referências do Firebase
const database = firebase.database();
const storage = firebase.storage();
const auth = firebase.auth();

// Referências principais
const propriedadesRef = database.ref('propriedades');
const corretoresRef = database.ref('corretores');
const leadsRef = database.ref('leads');

// Exportar para uso global (sem ES6 modules)
window.db = database;
window.storageRef = storage;
window.auth = auth;
window.firebaseApp = firebase.app();
window.propriedadesRef = propriedadesRef;
window.corretoresRef = corretoresRef;
window.leadsRef = leadsRef;

console.log("✅ Firebase configurado e pronto!");