import {openStore} from './store.js';
const tables=['keys','credentials','sessions','quotes','receipts','events','revoked'];
export function dumpStore(db){return Object.fromEntries(tables.map(name=>[name,db.prepare('SELECT * FROM '+name).all()]))}
export function restoreStore(snapshot){
const db=openStore(':memory:');if(!snapshot)return db;
db.exec('BEGIN');try{for(const name of tables){for(const row of snapshot[name]||[]){const keys=Object.keys(row);const schema=new Set(db.prepare('PRAGMA table_info('+name+')').all().map(c=>c.name));if(keys.some(k=>!schema.has(k)))throw new Error('Invalid workspace snapshot.');
db.prepare('INSERT INTO '+name+' ('+keys.join(',')+') VALUES ('+keys.map(()=>'?').join(',')+')').run(...keys.map(k=>row[k]));}}db.exec('COMMIT');return db}catch(e){db.exec('ROLLBACK');db.close();throw e}
}

