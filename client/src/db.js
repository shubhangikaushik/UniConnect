import {openDB} from "idb";
const dbPromise=openDB("uniconnect-db",1,{upgrade(db){db.createObjectStore("cache");db.createObjectStore("queue",{keyPath:"id",autoIncrement:true});}});
export async function cacheSet(key,value){(await dbPromise).put("cache",value,key);}
export async function cacheGet(key){return (await dbPromise).get("cache",key);}
export async function queueAction(action){return (await dbPromise).add("queue",{...action,createdAt:Date.now()});}
export async function queueList(){return (await dbPromise).getAll("queue");}
export async function queueDelete(id){return (await dbPromise).delete("queue",id);}
