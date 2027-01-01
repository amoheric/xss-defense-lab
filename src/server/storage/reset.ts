import { openMessages } from "./messages.js";
const store = openMessages();
try { store.clear(); console.log("Local synthetic message store reset."); }
finally { store.close(); }
