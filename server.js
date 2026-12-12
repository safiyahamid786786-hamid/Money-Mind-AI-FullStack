require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Database = require("better-sqlite3");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;
const SECRET = process.env.JWT_SECRET || "development_only_change_this_secret";
const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
const db = new Database(path.join(dataDir, "money_mind.db"));
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS transactions (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT NOT NULL,
 amount REAL NOT NULL, type TEXT NOT NULL CHECK(type IN ('income','expense')),
 category TEXT NOT NULL, date TEXT NOT NULL, note TEXT DEFAULT '',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS budgets (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, category TEXT NOT NULL,
 amount REAL NOT NULL, UNIQUE(user_id,category),
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS goals (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT NOT NULL,
 target REAL NOT NULL, saved REAL NOT NULL DEFAULT 0,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
`);
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname,"public")));

function auth(req,res,next){
 const h=req.headers.authorization||"";
 const token=h.startsWith("Bearer ")?h.slice(7):null;
 if(!token) return res.status(401).json({error:"Please log in to continue."});
 try { req.user=jwt.verify(token,SECRET); next(); }
 catch { return res.status(401).json({error:"Your session expired. Please log in again."}); }
}
const emailOK=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e||"");
app.post("/api/auth/register",(req,res)=>{
 const {name,email,password}=req.body||{};
 if(!name?.trim()||!emailOK(email)||!password||password.length<8)
  return res.status(400).json({error:"Enter your name, a valid email and a password of at least 8 characters."});
 try {
  const info=db.prepare("INSERT INTO users(name,email,password_hash) VALUES(?,?,?)").run(name.trim(),email.toLowerCase(),bcrypt.hashSync(password,12));
  const user={id:info.lastInsertRowid,name:name.trim(),email:email.toLowerCase()};
  const token=jwt.sign({id:user.id,email:user.email},SECRET,{expiresIn:"7d"});
  res.status(201).json({token,user});
 } catch(e){res.status(409).json({error:"An account with this email already exists."});}
});
app.post("/api/auth/login",(req,res)=>{
 const {email,password}=req.body||{};
 const user=db.prepare("SELECT * FROM users WHERE email=?").get((email||"").toLowerCase());
 if(!user||!bcrypt.compareSync(password||"",user.password_hash)) return res.status(401).json({error:"Incorrect email or password."});
 const token=jwt.sign({id:user.id,email:user.email},SECRET,{expiresIn:"7d"});
 res.json({token,user:{id:user.id,name:user.name,email:user.email}});
});
app.get("/api/auth/me",auth,(req,res)=>{
 const user=db.prepare("SELECT id,name,email FROM users WHERE id=?").get(req.user.id);
 if(!user)return res.status(404).json({error:"User not found"});
 res.json({user});
});
app.get("/api/transactions",auth,(req,res)=>res.json(db.prepare("SELECT * FROM transactions WHERE user_id=? ORDER BY date DESC,id DESC").all(req.user.id)));
app.post("/api/transactions",auth,(req,res)=>{
 const {name,amount,type,category,date,note=""}=req.body||{};
 if(!name?.trim()||!(Number(amount)>0)||!["income","expense"].includes(type)||!category||!date) return res.status(400).json({error:"Please provide valid transaction details."});
 const info=db.prepare("INSERT INTO transactions(user_id,name,amount,type,category,date,note) VALUES(?,?,?,?,?,?,?)").run(req.user.id,name.trim(),Number(amount),type,category,date,note);
 res.status(201).json(db.prepare("SELECT * FROM transactions WHERE id=?").get(info.lastInsertRowid));
});
app.put("/api/transactions/:id",auth,(req,res)=>{
 const {name,amount,type,category,date,note=""}=req.body||{};
 if(!name?.trim()||!(Number(amount)>0)||!["income","expense"].includes(type)||!category||!date)return res.status(400).json({error:"Please provide valid transaction details."});
 const result=db.prepare("UPDATE transactions SET name=?,amount=?,type=?,category=?,date=?,note=? WHERE id=? AND user_id=?").run(name.trim(),Number(amount),type,category,date,note,req.params.id,req.user.id);
 if(!result.changes)return res.status(404).json({error:"Transaction not found"});
 res.json(db.prepare("SELECT * FROM transactions WHERE id=?").get(req.params.id));
});
app.delete("/api/transactions/:id",auth,(req,res)=>{
 const r=db.prepare("DELETE FROM transactions WHERE id=? AND user_id=?").run(req.params.id,req.user.id);
 if(!r.changes)return res.status(404).json({error:"Transaction not found"});
 res.json({success:true});
});
app.get("/api/budgets",auth,(req,res)=>res.json(db.prepare("SELECT * FROM budgets WHERE user_id=? ORDER BY category").all(req.user.id)));
app.post("/api/budgets",auth,(req,res)=>{
 const {category,amount}=req.body||{};
 if(!category||!(Number(amount)>0))return res.status(400).json({error:"Enter a category and positive budget amount."});
 db.prepare("INSERT INTO budgets(user_id,category,amount) VALUES(?,?,?) ON CONFLICT(user_id,category) DO UPDATE SET amount=excluded.amount").run(req.user.id,category,Number(amount));
 res.json(db.prepare("SELECT * FROM budgets WHERE user_id=? AND category=?").get(req.user.id,category));
});
app.delete("/api/budgets/:id",auth,(req,res)=>{const r=db.prepare("DELETE FROM budgets WHERE id=? AND user_id=?").run(req.params.id,req.user.id);if(!r.changes)return res.status(404).json({error:"Budget not found"});res.json({success:true});});
app.get("/api/goals",auth,(req,res)=>res.json(db.prepare("SELECT * FROM goals WHERE user_id=? ORDER BY id DESC").all(req.user.id)));
app.post("/api/goals",auth,(req,res)=>{
 const {name,target,saved=0}=req.body||{};
 if(!name?.trim()||!(Number(target)>0)||Number(saved)<0)return res.status(400).json({error:"Enter a goal name and valid amounts."});
 const info=db.prepare("INSERT INTO goals(user_id,name,target,saved) VALUES(?,?,?,?)").run(req.user.id,name.trim(),Number(target),Number(saved));
 res.status(201).json(db.prepare("SELECT * FROM goals WHERE id=?").get(info.lastInsertRowid));
});
app.patch("/api/goals/:id/contribute",auth,(req,res)=>{
 const amount=Number(req.body.amount);if(!(amount>0))return res.status(400).json({error:"Enter a positive contribution."});
 const r=db.prepare("UPDATE goals SET saved=saved+? WHERE id=? AND user_id=?").run(amount,req.params.id,req.user.id);
 if(!r.changes)return res.status(404).json({error:"Goal not found"});
 res.json(db.prepare("SELECT * FROM goals WHERE id=?").get(req.params.id));
});
app.delete("/api/goals/:id",auth,(req,res)=>{const r=db.prepare("DELETE FROM goals WHERE id=? AND user_id=?").run(req.params.id,req.user.id);if(!r.changes)return res.status(404).json({error:"Goal not found"});res.json({success:true});});
app.get("/api/health",(req,res)=>res.json({status:"ok",database:"connected"}));
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log(`Money Mind AI running at http://localhost:${PORT}`));
