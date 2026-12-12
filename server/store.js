import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
export function openStore(path=process.env.PROOFPAY_DB||'.data/proofpay.sqlite'){
if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});
const db=new DatabaseSync(path);
db.exec(`PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS keys(name TEXT PRIMARY KEY,pem TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS credentials(name TEXT PRIMARY KEY,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS quotes(id TEXT PRIMARY KEY,session TEXT NOT NULL,data TEXT NOT NULL,status TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS receipts(id TEXT PRIMARY KEY,session TEXT NOT NULL,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,session TEXT NOT NULL,at TEXT NOT NULL,type TEXT NOT NULL,detail TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS revoked(session TEXT NOT NULL,credential TEXT NOT NULL,PRIMARY KEY(session,credential));`);
return db;
}

